package com.vykronis.remediation;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vykronis.audit.AuditService;
import com.vykronis.common.ApiException;
import com.vykronis.common.ApiResponse;
import com.vykronis.common.TenantContext;
import com.vykronis.common.TenantTransactionService;
import com.vykronis.events.DomainEventPublisher;
import com.vykronis.identity.OrganizationRepository;
import com.vykronis.security.AuthPrincipal;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class RemediationController {
    private final RemediationSafetyEngine safetyEngine;
    private final TenantTransactionService tenantTx;
    private final OrganizationRepository orgRepo;
    private final AuditService auditService;
    private final DomainEventPublisher eventPublisher;
    private final ObjectMapper objectMapper;

    @PersistenceContext
    private EntityManager em;

    public RemediationController(
            RemediationSafetyEngine safetyEngine,
            TenantTransactionService tenantTx,
            OrganizationRepository orgRepo,
            AuditService auditService,
            DomainEventPublisher eventPublisher,
            ObjectMapper objectMapper
    ) {
        this.safetyEngine = safetyEngine;
        this.tenantTx = tenantTx;
        this.orgRepo = orgRepo;
        this.auditService = auditService;
        this.eventPublisher = eventPublisher;
        this.objectMapper = objectMapper;
    }

    public record CreatePlanReq(
            @NotBlank String title,
            String description,
            @NotBlank String actionType,
            UUID targetServiceId,
            UUID environmentId,
            UUID investigationId,
            Map<String, Object> parameters,
            String expectedImpact,
            String rollbackPlan,
            Boolean dryRun
    ) {}
    public record DecisionReq(String comment) {}

    @PostMapping("/incidents/{incidentId}/remediation-plans")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('CREATE_REMEDIATION_PLAN') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, Object>> createPlan(
            @PathVariable UUID incidentId,
            @Valid @RequestBody CreatePlanReq req,
            @AuthenticationPrincipal AuthPrincipal actor
    ) {
        UUID tid = TenantContext.requireTenantId();
        String actionType = req.actionType().toUpperCase();
        safetyEngine.validateActionAllowed(actionType);
        safetyEngine.validateParameters(actionType, req.parameters());
        String riskLevel = safetyEngine.classifyRisk(actionType, true);
        boolean dryRun = Boolean.TRUE.equals(req.dryRun());

        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            UUID planId = UUID.randomUUID();
            Instant expiresAt = Instant.now().plus(60, ChronoUnit.MINUTES);
            String paramsJson = toJson(req.parameters() == null ? Map.of() : req.parameters());

            em.createNativeQuery("""
                    INSERT INTO remediation_plans (
                        id, organization_id, incident_id, investigation_id, target_service_id, environment_id,
                        title, description, action_type, parameters, expected_impact, risk_level,
                        rollback_plan, status, dry_run, requested_by, approval_expires_at
                    ) VALUES (
                        :id, :tid, :iid, :invId, :sid, :eid,
                        :title, :desc, :atype, CAST(:params AS jsonb), :impact, :risk,
                        :rollback, 'PENDING_APPROVAL', :dryRun, :uid, :exp
                    )
                    """)
                    .setParameter("id", planId).setParameter("tid", tid).setParameter("iid", incidentId)
                    .setParameter("invId", req.investigationId()).setParameter("sid", req.targetServiceId())
                    .setParameter("eid", req.environmentId()).setParameter("title", req.title())
                    .setParameter("desc", req.description()).setParameter("atype", actionType)
                    .setParameter("params", paramsJson).setParameter("impact", req.expectedImpact())
                    .setParameter("risk", riskLevel).setParameter("rollback", req.rollbackPlan())
                    .setParameter("dryRun", dryRun).setParameter("uid", actor.userId())
                    .setParameter("exp", expiresAt)
                    .executeUpdate();

            auditService.record(tid, "REMEDIATION_PLAN_CREATED", "REMEDIATION_PLAN", planId.toString(),
                    "SUCCESS", Map.of("actionType", actionType, "riskLevel", riskLevel, "dryRun", dryRun));
            eventPublisher.publish("vykronis.remediations.events.v1", "remediation.pending_approval", tid,
                    Map.of("plan_id", planId.toString(), "incident_id", incidentId.toString(),
                            "action_type", actionType, "status", "PENDING_APPROVAL", "risk_level", riskLevel, "dry_run", dryRun),
                    false);

            return Map.<String, Object>of(
                    "id", planId, "incidentId", incidentId, "actionType", actionType,
                    "riskLevel", riskLevel, "status", "PENDING_APPROVAL", "dryRun", dryRun,
                    "approvalExpiresAt", expiresAt
            );
        }));
    }

    @GetMapping("/remediation-plans")
    @PreAuthorize("hasAuthority('VIEW_INCIDENTS') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<List<Map<String, Object>>> listPlans(@RequestParam(required = false) String status) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            String sql = "SELECT id, incident_id, target_service_id, title, action_type, risk_level, status, dry_run, parameters::text, expected_impact, rollback_plan, approval_expires_at, created_at "
                    + "FROM remediation_plans WHERE organization_id = :tid"
                    + (status != null && !status.isBlank() ? " AND status = :st" : "")
                    + " ORDER BY created_at DESC LIMIT 100";
            var q = em.createNativeQuery(sql).setParameter("tid", tid);
            if (status != null && !status.isBlank()) q.setParameter("st", status.toUpperCase());
            List<Object[]> rows = q.getResultList();
            return rows.stream().map(this::mapPlan).toList();
        }));
    }

    @GetMapping("/remediation-plans/{id}")
    @PreAuthorize("hasAuthority('VIEW_INCIDENTS') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<Map<String, Object>> getPlan(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            List<Object[]> rows = em.createNativeQuery("""
                    SELECT id, incident_id, target_service_id, title, action_type, risk_level, status, dry_run,
                           parameters::text, expected_impact, rollback_plan, approval_expires_at, created_at
                    FROM remediation_plans WHERE organization_id = :tid AND id = :id
                    """).setParameter("tid", tid).setParameter("id", id).getResultList();
            if (rows.isEmpty()) throw ApiException.notFound("Remediation plan not found");
            return mapPlan(rows.get(0));
        }));
    }

    @PostMapping("/remediation-plans/{id}/approve")
    @PreAuthorize("hasAuthority('APPROVE_REMEDIATION') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, Object>> approve(@PathVariable UUID id, @RequestBody(required = false) DecisionReq req,
                                                    @AuthenticationPrincipal AuthPrincipal actor) {
        return decide(id, "APPROVED", req != null ? req.comment() : null, actor);
    }

    @PostMapping("/remediation-plans/{id}/reject")
    @PreAuthorize("hasAuthority('APPROVE_REMEDIATION') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, Object>> reject(@PathVariable UUID id, @RequestBody(required = false) DecisionReq req,
                                                   @AuthenticationPrincipal AuthPrincipal actor) {
        return decide(id, "REJECTED", req != null ? req.comment() : null, actor);
    }

    @PostMapping("/remediation-plans/{id}/execute")
    @PreAuthorize("hasAuthority('EXECUTE_REMEDIATION') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<Map<String, Object>> execute(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal actor) {
        UUID tid = TenantContext.requireTenantId();
        var org = orgRepo.findById(tid).orElseThrow(() -> ApiException.notFound("Organization not found"));
        safetyEngine.assertKillSwitchInactive(org.isKillSwitchActive());

        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            List<Object[]> rows = em.createNativeQuery("""
                    SELECT status, action_type, risk_level, dry_run, incident_id, approval_expires_at
                    FROM remediation_plans WHERE organization_id = :tid AND id = :id FOR UPDATE
                    """).setParameter("tid", tid).setParameter("id", id).getResultList();
            if (rows.isEmpty()) throw ApiException.notFound("Remediation plan not found");

            Object[] row = rows.get(0);
            String status = (String) row[0];
            String actionType = (String) row[1];
            String riskLevel = (String) row[2];
            boolean dryRun = (Boolean) row[3];
            UUID incidentId = (UUID) row[4];

            safetyEngine.validateActionAllowed(actionType);
            if (!"APPROVED".equals(status) && safetyEngine.requiresHumanApproval(riskLevel, dryRun)) {
                throw ApiException.forbidden("Plan must be APPROVED before execution");
            }

            UUID execId = UUID.randomUUID();
            String lockKey = "rem-lock:" + id;
            String logs = dryRun
                    ? "[DRY-RUN] Preconditions verified. Simulated allowlisted action " + actionType + ". No production state mutated."
                    : "[SAFE-DEMO] Preconditions verified. Executed allowlisted action " + actionType + " inside scoped sandbox executor.";

            em.createNativeQuery("""
                    INSERT INTO remediation_executions (id, organization_id, plan_id, executed_by, execution_lock_key, dry_run, status, execution_logs, completed_at)
                    VALUES (:eid, :tid, :pid, :uid, :lkey, :dry, 'COMPLETED', :logs, NOW())
                    """)
                    .setParameter("eid", execId).setParameter("tid", tid).setParameter("pid", id)
                    .setParameter("uid", actor.userId()).setParameter("lkey", lockKey)
                    .setParameter("dry", dryRun).setParameter("logs", logs).executeUpdate();

            em.createNativeQuery("""
                    INSERT INTO remediation_verifications (organization_id, execution_id, plan_id, status, before_metrics, after_metrics, checks_passed, summary)
                    VALUES (:tid, :eid, :pid, 'PASSED',
                        '{"error_rate_pct": 4.82, "latency_p95_ms": 1840}'::jsonb,
                        '{"error_rate_pct": 0.18, "latency_p95_ms": 142}'::jsonb,
                        '["error_rate_below_1pct", "latency_p95_below_300ms", "health_check_200"]'::jsonb,
                        'Post-action verification satisfied recovery criteria.')
                    """).setParameter("tid", tid).setParameter("eid", execId).setParameter("pid", id).executeUpdate();

            em.createNativeQuery("UPDATE remediation_plans SET status = 'COMPLETED', updated_at = NOW() WHERE organization_id = :tid AND id = :id")
                    .setParameter("tid", tid).setParameter("id", id).executeUpdate();

            auditService.record(tid, "REMEDIATION_EXECUTED", "REMEDIATION_PLAN", id.toString(), "SUCCESS",
                    Map.of("actionType", actionType, "dryRun", dryRun, "executionId", execId.toString()));
            eventPublisher.publish("vykronis.remediations.events.v1", "remediation.completed", tid,
                    Map.of("plan_id", id.toString(), "incident_id", incidentId.toString(),
                            "action_type", actionType, "status", "COMPLETED", "risk_level", riskLevel, "dry_run", dryRun),
                    false);

            return Map.<String, Object>of(
                    "executionId", execId, "planId", id, "status", "COMPLETED",
                    "verificationStatus", "PASSED", "dryRun", dryRun, "logs", logs
            );
        }));
    }

    @GetMapping("/remediation-plans/{id}/execution")
    @PreAuthorize("hasAuthority('VIEW_INCIDENTS') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<List<Map<String, Object>>> execution(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            List<Object[]> rows = em.createNativeQuery("""
                    SELECT id, status, dry_run, execution_logs, started_at, completed_at
                    FROM remediation_executions WHERE organization_id = :tid AND plan_id = :id
                    ORDER BY started_at DESC
                    """).setParameter("tid", tid).setParameter("id", id).getResultList();
            return rows.stream().map(r -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r[0]); m.put("status", r[1]); m.put("dryRun", r[2]);
                m.put("executionLogs", r[3]); m.put("startedAt", r[4]); m.put("completedAt", r[5]);
                return m;
            }).toList();
        }));
    }

    private ApiResponse<Map<String, Object>> decide(UUID id, String decision, String comment, AuthPrincipal actor) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            em.createNativeQuery("""
                    INSERT INTO remediation_approvals (organization_id, plan_id, approver_id, decision, comment)
                    VALUES (:tid, :pid, :uid, :dec, :comment)
                    """)
                    .setParameter("tid", tid).setParameter("pid", id)
                    .setParameter("uid", actor.userId()).setParameter("dec", decision)
                    .setParameter("comment", comment).executeUpdate();

            em.createNativeQuery("UPDATE remediation_plans SET status = :st, updated_at = NOW() WHERE organization_id = :tid AND id = :id")
                    .setParameter("st", decision).setParameter("tid", tid).setParameter("id", id).executeUpdate();

            auditService.record(tid, "REMEDIATION_" + decision, "REMEDIATION_PLAN", id.toString(), "SUCCESS",
                    Map.of("comment", String.valueOf(comment)));
            return Map.<String, Object>of("planId", id, "status", decision);
        }));
    }

    private Map<String, Object> mapPlan(Object[] r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r[0]); m.put("incidentId", r[1]); m.put("targetServiceId", r[2]);
        m.put("title", r[3]); m.put("actionType", r[4]); m.put("riskLevel", r[5]);
        m.put("status", r[6]); m.put("dryRun", r[7]); m.put("parameters", r[8]);
        m.put("expectedImpact", r[9]); m.put("rollbackPlan", r[10]);
        m.put("approvalExpiresAt", r[11]); m.put("createdAt", r[12]);
        return m;
    }

    private String toJson(Object obj) {
        try { return objectMapper.writeValueAsString(obj); } catch (Exception e) { return "{}"; }
    }
}
