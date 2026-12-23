package com.vykronis.investigation;

import com.vykronis.audit.AuditService;
import com.vykronis.common.ApiException;
import com.vykronis.common.ApiResponse;
import com.vykronis.common.TenantContext;
import com.vykronis.common.TenantTransactionService;
import com.vykronis.events.DomainEventPublisher;
import com.vykronis.security.AuthPrincipal;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class InvestigationController {
    private final TenantTransactionService tenantTx;
    private final AuditService auditService;
    private final DomainEventPublisher eventPublisher;
    private final String aiEngineUrl;
    private final String internalToken;
    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    @PersistenceContext
    private EntityManager em;

    public InvestigationController(
            TenantTransactionService tenantTx,
            AuditService auditService,
            DomainEventPublisher eventPublisher,
            @Value("${vykronis.ai-engine.url:http://localhost:8000}") String aiEngineUrl,
            @Value("${vykronis.security.internal-service-token}") String internalToken
    ) {
        this.tenantTx = tenantTx;
        this.auditService = auditService;
        this.eventPublisher = eventPublisher;
        this.aiEngineUrl = aiEngineUrl;
        this.internalToken = internalToken;
    }

    @PostMapping("/incidents/{incidentId}/investigations")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @PreAuthorize("hasAuthority('RUN_INVESTIGATION') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, Object>> start(@PathVariable UUID incidentId,
                                                  @AuthenticationPrincipal AuthPrincipal actor) {
        UUID tid = TenantContext.requireTenantId();
        Map<String, Object> created = tenantTx.executeInTenant(tid, () -> {
            long seq = ((Number) em.createNativeQuery("SELECT COUNT(*) FROM investigations WHERE organization_id = :tid")
                    .setParameter("tid", tid).getSingleResult()).longValue() + 1;
            UUID invId = UUID.randomUUID();
            String key = String.format("INV-%04d", seq);

            em.createNativeQuery("""
                    INSERT INTO investigations (id, organization_id, incident_id, investigation_key, workflow_state, status, ai_mode, triggered_by)
                    VALUES (:id, :tid, :iid, :key, 'TRIAGE', 'RUNNING', 'demo_deterministic', :uid)
                    """)
                    .setParameter("id", invId)
                    .setParameter("tid", tid)
                    .setParameter("iid", incidentId)
                    .setParameter("key", key)
                    .setParameter("uid", actor.userId())
                    .executeUpdate();

            auditService.record(tid, "INVESTIGATION_STARTED", "INVESTIGATION", invId.toString(), "SUCCESS",
                    Map.of("incidentId", incidentId.toString(), "key", key));

            eventPublisher.publish("vykronis.investigations.events.v1", "investigation.started", tid,
                    Map.of("investigation_id", invId.toString(), "incident_id", incidentId.toString(),
                            "workflow_state", "TRIAGE", "status", "RUNNING", "ai_mode", "demo_deterministic"),
                    false);

            // Trigger Python FastAPI AI Engine asynchronously with internal auth token
            dispatchToAiEngine(invId, tid, incidentId);

            return Map.<String, Object>of(
                    "id", invId,
                    "investigationKey", key,
                    "incidentId", incidentId,
                    "workflowState", "TRIAGE",
                    "status", "RUNNING"
            );
        });
        return ApiResponse.ok(created);
    }

    @GetMapping("/investigations")
    @PreAuthorize("hasAuthority('VIEW_INCIDENTS') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<List<Map<String, Object>>> list() {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            List<Object[]> rows = em.createNativeQuery("""
                    SELECT id, incident_id, investigation_key, workflow_state, status, ai_mode, model_name,
                           summary, started_at, completed_at, duration_ms
                    FROM investigations WHERE organization_id = :tid
                    ORDER BY started_at DESC LIMIT 100
                    """).setParameter("tid", tid).getResultList();
            return rows.stream().map(this::mapInvestigationRow).toList();
        }));
    }

    @GetMapping("/investigations/{id}")
    @PreAuthorize("hasAuthority('VIEW_INCIDENTS') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<Map<String, Object>> get(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            List<Object[]> rows = em.createNativeQuery("""
                    SELECT id, incident_id, investigation_key, workflow_state, status, ai_mode, model_name,
                           summary, started_at, completed_at, duration_ms
                    FROM investigations WHERE organization_id = :tid AND id = :id
                    """).setParameter("tid", tid).setParameter("id", id).getResultList();
            if (rows.isEmpty()) throw ApiException.notFound("Investigation not found");
            Map<String, Object> result = new LinkedHashMap<>(mapInvestigationRow(rows.get(0)));
            result.put("hypotheses", loadHypotheses(tid, id));
            return result;
        }));
    }

    @PostMapping("/investigations/{id}/cancel")
    @PreAuthorize("hasAuthority('RUN_INVESTIGATION') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, Object>> cancel(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            int updated = em.createNativeQuery("""
                    UPDATE investigations SET status = 'CANCELLED', workflow_state = 'CANCELLED', completed_at = NOW()
                    WHERE organization_id = :tid AND id = :id AND status IN ('QUEUED', 'RUNNING')
                    """).setParameter("tid", tid).setParameter("id", id).executeUpdate();
            if (updated == 0) throw ApiException.badRequest("Investigation cannot be cancelled in its current state");
            auditService.record(tid, "INVESTIGATION_CANCELLED", "INVESTIGATION", id.toString(), "SUCCESS", Map.of());
            return Map.<String, Object>of("id", id, "status", "CANCELLED");
        }));
    }

    @GetMapping("/investigations/{id}/agents")
    @PreAuthorize("hasAuthority('VIEW_INCIDENTS') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<List<Map<String, Object>>> agents(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            List<Object[]> rows = em.createNativeQuery("""
                    SELECT id, agent_name, status, input_summary, output_json::text, tokens_used,
                           latency_ms, prompt_injection_flagged, started_at, completed_at
                    FROM agent_runs WHERE organization_id = :tid AND investigation_id = :id
                    ORDER BY started_at ASC
                    """).setParameter("tid", tid).setParameter("id", id).getResultList();
            return rows.stream().map(r -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r[0]); m.put("agentName", r[1]); m.put("status", r[2]);
                m.put("inputSummary", r[3]); m.put("outputJson", r[4]); m.put("tokensUsed", r[5]);
                m.put("latencyMs", r[6]); m.put("promptInjectionFlagged", r[7]);
                m.put("startedAt", r[8]); m.put("completedAt", r[9]);
                return m;
            }).toList();
        }));
    }

    @GetMapping("/investigations/{id}/evidence")
    @PreAuthorize("hasAuthority('VIEW_INCIDENTS') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<List<Map<String, Object>>> evidence(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            List<Object[]> rows = em.createNativeQuery("""
                    SELECT id, evidence_type, classification, source_ref, title, content, observed_at
                    FROM agent_evidence WHERE organization_id = :tid AND investigation_id = :id
                    ORDER BY created_at ASC
                    """).setParameter("tid", tid).setParameter("id", id).getResultList();
            return rows.stream().map(r -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r[0]); m.put("evidenceType", r[1]); m.put("classification", r[2]);
                m.put("sourceRef", r[3]); m.put("title", r[4]); m.put("content", r[5]);
                m.put("observedAt", r[6]);
                return m;
            }).toList();
        }));
    }

    private void dispatchToAiEngine(UUID invId, UUID orgId, UUID incidentId) {
        try {
            String body = """
                    {"investigation_id":"%s","organization_id":"%s","incident_id":"%s"}
                    """.formatted(invId, orgId, incidentId);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(aiEngineUrl + "/api/v1/investigations/run"))
                    .header("Content-Type", "application/json")
                    .header("X-Internal-Token", internalToken)
                    .timeout(Duration.ofSeconds(5))
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            httpClient.sendAsync(req, HttpResponse.BodyHandlers.ofString());
        } catch (Exception ignored) {
            // AI Engine may be offline in minimal dev environments; investigation stays QUEUED/RUNNING.
        }
    }

    private Map<String, Object> mapInvestigationRow(Object[] r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r[0]); m.put("incidentId", r[1]); m.put("investigationKey", r[2]);
        m.put("workflowState", r[3]); m.put("status", r[4]); m.put("aiMode", r[5]);
        m.put("modelName", r[6]); m.put("summary", r[7]); m.put("startedAt", r[8]);
        m.put("completedAt", r[9]); m.put("durationMs", r[10]);
        return m;
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> loadHypotheses(UUID tid, UUID invId) {
        List<Object[]> rows = em.createNativeQuery("""
                SELECT id, rank_order, title, description, confidence_estimate, is_verified,
                       supporting_evidence::text, contradicting_evidence::text, missing_evidence::text, recommendations::text
                FROM root_cause_hypotheses WHERE organization_id = :tid AND investigation_id = :invId
                ORDER BY rank_order ASC
                """).setParameter("tid", tid).setParameter("invId", invId).getResultList();
        return rows.stream().map(r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r[0]); m.put("rankOrder", r[1]); m.put("title", r[2]);
            m.put("description", r[3]); m.put("confidenceEstimate", r[4]); m.put("isVerified", r[5]);
            m.put("supportingEvidence", r[6]); m.put("contradictingEvidence", r[7]);
            m.put("missingEvidence", r[8]); m.put("recommendations", r[9]);
            return m;
        }).toList();
    }
}
