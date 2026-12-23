package com.vykronis.incident;

import com.vykronis.audit.AuditService;
import com.vykronis.common.ApiException;
import com.vykronis.common.TenantTransactionService;
import com.vykronis.events.DomainEventPublisher;
import com.vykronis.security.AuthPrincipal;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class IncidentService {
    private static final String TOPIC = "vykronis.incidents.events.v1";

    private final IncidentRepository repo;
    private final TenantTransactionService tenantTx;
    private final AuditService auditService;
    private final DomainEventPublisher eventPublisher;

    @PersistenceContext
    private EntityManager em;

    public IncidentService(IncidentRepository repo, TenantTransactionService tenantTx,
                           AuditService auditService, DomainEventPublisher eventPublisher) {
        this.repo = repo;
        this.tenantTx = tenantTx;
        this.auditService = auditService;
        this.eventPublisher = eventPublisher;
    }

    public Page<Incident> list(UUID orgId, String severity, String status, String query, Pageable pageable) {
        return tenantTx.executeInTenant(orgId, () -> {
            Specification<Incident> spec = (root, q, cb) -> cb.equal(root.get("organizationId"), orgId);
            if (severity != null && !severity.isBlank()) {
                spec = spec.and((root, q, cb) -> cb.equal(root.get("severity"), severity.trim().toUpperCase()));
            }
            if (status != null && !status.isBlank()) {
                spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status.trim().toUpperCase()));
            }
            if (query != null && !query.isBlank()) {
                String pattern = "%" + query.trim().toLowerCase() + "%";
                spec = spec.and((root, q, cb) -> cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("incidentKey")), pattern)
                ));
            }
            return repo.findAll(spec, pageable);
        });
    }

    public Incident create(UUID orgId, AuthPrincipal actor, String title, String description,
                           String severity, UUID environmentId, String scenarioType,
                           List<UUID> serviceIds, List<String> tags, boolean synthetic) {
        return tenantTx.executeInTenant(orgId, () -> {
            long seq = repo.countByOrganizationId(orgId) + 1;
            Incident inc = new Incident();
            inc.setOrganizationId(orgId);
            inc.setEnvironmentId(environmentId);
            inc.setIncidentKey(String.format("INC-%04d", seq));
            inc.setTitle(title.trim());
            inc.setDescription(description);
            inc.setSeverity(severity.toUpperCase());
            inc.setStatus("OPEN");
            inc.setScenarioType(scenarioType);
            inc.setCreatedBy(actor != null ? actor.userId() : null);
            inc.setSynthetic(synthetic);
            inc.setTags(tags);
            inc.setDetectedAt(Instant.now());
            inc.setMttdSeconds(45);
            inc = repo.save(inc);

            if (serviceIds != null) {
                for (UUID sid : serviceIds) {
                    em.createNativeQuery("""
                            INSERT INTO incident_services (incident_id, service_id, organization_id, impact_level)
                            VALUES (:iid, :sid, :oid, 'DIRECT') ON CONFLICT DO NOTHING
                            """)
                            .setParameter("iid", inc.getId())
                            .setParameter("sid", sid)
                            .setParameter("oid", orgId)
                            .executeUpdate();
                }
            }

            addTimeline(orgId, inc.getId(), "INCIDENT_CREATED", actor, "Incident created with severity " + inc.getSeverity());
            recordStatusChange(orgId, inc.getId(), null, "OPEN", actor, "Initial creation");
            auditService.record(orgId, "INCIDENT_CREATED", "INCIDENT", inc.getId().toString(), "SUCCESS",
                    Map.of("key", inc.getIncidentKey(), "severity", inc.getSeverity()));
            publishEvent("incident.created", orgId, inc);
            return inc;
        });
    }

    public Incident getById(UUID orgId, UUID id) {
        return tenantTx.executeInTenant(orgId, () ->
                repo.findByIdAndOrganizationId(id, orgId)
                        .orElseThrow(() -> ApiException.notFound("Incident not found")));
    }

    public Incident update(UUID orgId, UUID id, AuthPrincipal actor, String title, String description, String severity) {
        return tenantTx.executeInTenant(orgId, () -> {
            Incident inc = requireIncident(orgId, id);
            if (title != null && !title.isBlank()) inc.setTitle(title.trim());
            if (description != null) inc.setDescription(description);
            if (severity != null && !severity.isBlank()) inc.setSeverity(severity.toUpperCase());
            inc.setUpdatedAt(Instant.now());
            inc = repo.save(inc);
            addTimeline(orgId, id, "INCIDENT_UPDATED", actor, "Incident metadata updated");
            publishEvent("incident.updated", orgId, inc);
            return inc;
        });
    }

    public Incident assign(UUID orgId, UUID id, AuthPrincipal actor, UUID assigneeId, String note) {
        return tenantTx.executeInTenant(orgId, () -> {
            Incident inc = requireIncident(orgId, id);
            inc.setAssigneeId(assigneeId);
            inc.setUpdatedAt(Instant.now());
            inc = repo.save(inc);
            em.createNativeQuery("""
                    INSERT INTO incident_assignments (organization_id, incident_id, assignee_id, assigned_by, note)
                    VALUES (:oid, :iid, :aid, :by, :note)
                    """)
                    .setParameter("oid", orgId).setParameter("iid", id)
                    .setParameter("aid", assigneeId).setParameter("by", actor.userId())
                    .setParameter("note", note).executeUpdate();
            addTimeline(orgId, id, "INCIDENT_ASSIGNED", actor, "Assigned to engineer " + assigneeId);
            auditService.record(orgId, "INCIDENT_ASSIGNED", "INCIDENT", id.toString(), "SUCCESS",
                    Map.of("assigneeId", assigneeId.toString()));
            publishEvent("incident.updated", orgId, inc);
            return inc;
        });
    }

    public Incident acknowledge(UUID orgId, UUID id, AuthPrincipal actor) {
        return tenantTx.executeInTenant(orgId, () -> {
            Incident inc = requireIncident(orgId, id);
            String prev = inc.getStatus();
            inc.setStatus("ACKNOWLEDGED");
            inc.setAcknowledgedBy(actor.userId());
            inc.setAcknowledgedAt(Instant.now());
            inc.setUpdatedAt(Instant.now());
            inc = repo.save(inc);
            recordStatusChange(orgId, id, prev, "ACKNOWLEDGED", actor, "Acknowledged by responder");
            addTimeline(orgId, id, "INCIDENT_ACKNOWLEDGED", actor, "Incident acknowledged");
            publishEvent("incident.updated", orgId, inc);
            return inc;
        });
    }

    public Incident resolve(UUID orgId, UUID id, AuthPrincipal actor, String summary) {
        return tenantTx.executeInTenant(orgId, () -> {
            Incident inc = requireIncident(orgId, id);
            String prev = inc.getStatus();
            Instant now = Instant.now();
            inc.setStatus("RESOLVED");
            inc.setResolutionSummary(summary);
            inc.setResolvedAt(now);
            inc.setMttrSeconds((int) Math.max(1, Duration.between(inc.getDetectedAt(), now).getSeconds()));
            inc.setUpdatedAt(now);
            inc = repo.save(inc);
            recordStatusChange(orgId, id, prev, "RESOLVED", actor, summary);
            addTimeline(orgId, id, "INCIDENT_RESOLVED", actor, "Resolved: " + summary);
            auditService.record(orgId, "INCIDENT_RESOLVED", "INCIDENT", id.toString(), "SUCCESS",
                    Map.of("mttrSeconds", inc.getMttrSeconds()));
            publishEvent("incident.updated", orgId, inc);
            return inc;
        });
    }

    public Incident close(UUID orgId, UUID id, AuthPrincipal actor, String reason) {
        return tenantTx.executeInTenant(orgId, () -> {
            Incident inc = requireIncident(orgId, id);
            if (!"RESOLVED".equals(inc.getStatus())) {
                throw ApiException.badRequest("Only resolved incidents can be closed");
            }
            inc.setStatus("CLOSED");
            inc.setClosedAt(Instant.now());
            inc.setUpdatedAt(Instant.now());
            inc = repo.save(inc);
            recordStatusChange(orgId, id, "RESOLVED", "CLOSED", actor, reason);
            addTimeline(orgId, id, "INCIDENT_CLOSED", actor, "Incident closed");
            publishEvent("incident.updated", orgId, inc);
            return inc;
        });
    }

    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getTimeline(UUID orgId, UUID id) {
        return tenantTx.executeInTenant(orgId, () -> {
            requireIncident(orgId, id);
            List<Object[]> rows = em.createNativeQuery("""
                    SELECT id, event_type, actor_type, actor_name, summary, occurred_at
                    FROM incident_timeline
                    WHERE organization_id = :oid AND incident_id = :iid
                    ORDER BY occurred_at DESC
                    """)
                    .setParameter("oid", orgId).setParameter("iid", id).getResultList();
            return rows.stream().map(r -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r[0]);
                m.put("eventType", r[1]);
                m.put("actorType", r[2]);
                m.put("actorName", r[3]);
                m.put("summary", r[4]);
                m.put("occurredAt", r[5]);
                return m;
            }).toList();
        });
    }

    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getEvidence(UUID orgId, UUID id) {
        return tenantTx.executeInTenant(orgId, () -> {
            requireIncident(orgId, id);
            List<Object[]> rows = em.createNativeQuery("""
                    SELECT ae.id, ae.evidence_type, ae.classification, ae.title, ae.content, ae.source_ref, ae.observed_at
                    FROM agent_evidence ae
                    JOIN investigations i ON i.id = ae.investigation_id
                    WHERE ae.organization_id = :oid AND i.incident_id = :iid
                    ORDER BY ae.created_at DESC
                    """)
                    .setParameter("oid", orgId).setParameter("iid", id).getResultList();
            return rows.stream().map(r -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r[0]);
                m.put("evidenceType", r[1]);
                m.put("classification", r[2]);
                m.put("title", r[3]);
                m.put("content", r[4]);
                m.put("sourceRef", r[5]);
                m.put("observedAt", r[6]);
                return m;
            }).toList();
        });
    }

    private Incident requireIncident(UUID orgId, UUID id) {
        return repo.findByIdAndOrganizationId(id, orgId)
                .orElseThrow(() -> ApiException.notFound("Incident not found"));
    }

    private void addTimeline(UUID orgId, UUID incId, String eventType, AuthPrincipal actor, String summary) {
        em.createNativeQuery("""
                INSERT INTO incident_timeline (organization_id, incident_id, event_type, actor_type, actor_id, actor_name, summary)
                VALUES (:oid, :iid, :etype, :atype, :aid, :aname, :summary)
                """)
                .setParameter("oid", orgId)
                .setParameter("iid", incId)
                .setParameter("etype", eventType)
                .setParameter("atype", actor != null ? "USER" : "SYSTEM")
                .setParameter("aid", actor != null ? actor.userId() : null)
                .setParameter("aname", actor != null ? actor.fullName() : "VYKRONIS System")
                .setParameter("summary", summary)
                .executeUpdate();
    }

    private void recordStatusChange(UUID orgId, UUID incId, String from, String to, AuthPrincipal actor, String reason) {
        em.createNativeQuery("""
                INSERT INTO incident_status_history (organization_id, incident_id, from_status, to_status, changed_by, reason)
                VALUES (:oid, :iid, :from, :to, :by, :reason)
                """)
                .setParameter("oid", orgId).setParameter("iid", incId)
                .setParameter("from", from).setParameter("to", to)
                .setParameter("by", actor != null ? actor.userId() : null)
                .setParameter("reason", reason).executeUpdate();
    }

    private void publishEvent(String eventType, UUID orgId, Incident inc) {
        eventPublisher.publish(TOPIC, eventType, orgId, Map.of(
                "incident_id", inc.getId().toString(),
                "incident_key", inc.getIncidentKey(),
                "severity", inc.getSeverity(),
                "status", inc.getStatus(),
                "title", inc.getTitle(),
                "is_synthetic", inc.isSynthetic()
        ), inc.isSynthetic());
    }
}
