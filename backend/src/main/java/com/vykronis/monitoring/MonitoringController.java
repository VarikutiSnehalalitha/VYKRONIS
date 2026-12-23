package com.vykronis.monitoring;

import com.vykronis.common.ApiResponse;
import com.vykronis.common.TenantContext;
import com.vykronis.common.TenantTransactionService;
import com.vykronis.incident.IncidentRepository;
import com.vykronis.registry.ApplicationRepository;
import com.vykronis.registry.ServiceRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/v1/monitoring")
public class MonitoringController {
    private final TenantTransactionService tenantTx;
    private final ApplicationRepository appRepo;
    private final ServiceRepository svcRepo;
    private final IncidentRepository incidentRepo;

    @PersistenceContext
    private EntityManager em;

    public MonitoringController(TenantTransactionService tenantTx, ApplicationRepository appRepo,
                                ServiceRepository svcRepo, IncidentRepository incidentRepo) {
        this.tenantTx = tenantTx;
        this.appRepo = appRepo;
        this.svcRepo = svcRepo;
        this.incidentRepo = incidentRepo;
    }

    @GetMapping("/overview")
    @PreAuthorize("hasAuthority('VIEW_DASHBOARD') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, Object>> overview() {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            long apps = appRepo.findByOrganizationIdOrderByNameAsc(tid).size();
            long services = svcRepo.findByOrganizationIdOrderByNameAsc(tid).size();
            long healthy = svcRepo.countByOrganizationIdAndHealthStatus(tid, "HEALTHY");
            long degraded = svcRepo.countByOrganizationIdAndHealthStatus(tid, "DEGRADED");
            long critical = svcRepo.countByOrganizationIdAndHealthStatus(tid, "CRITICAL");
            long openIncidents = incidentRepo.countByOrganizationIdAndStatusIn(
                    tid, List.of("OPEN", "ACKNOWLEDGED", "INVESTIGATING", "MITIGATING", "ESCALATED"));
            long pendingApprovals = countSql("SELECT COUNT(*) FROM remediation_plans WHERE organization_id = :tid AND status = 'PENDING_APPROVAL'", tid);
            long activeInvestigations = countSql("SELECT COUNT(*) FROM investigations WHERE organization_id = :tid AND status IN ('QUEUED','RUNNING')", tid);

            Number avgMttd = (Number) em.createNativeQuery("SELECT COALESCE(AVG(mttd_seconds), 0) FROM incidents WHERE organization_id = :tid")
                    .setParameter("tid", tid).getSingleResult();
            Number avgMttr = (Number) em.createNativeQuery("SELECT COALESCE(AVG(mttr_seconds), 0) FROM incidents WHERE organization_id = :tid AND mttr_seconds IS NOT NULL")
                    .setParameter("tid", tid).getSingleResult();
            Number avgAvail = (Number) em.createNativeQuery("SELECT COALESCE(AVG(availability_pct), 99.95) FROM services WHERE organization_id = :tid")
                    .setParameter("tid", tid).getSingleResult();

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("totalApplications", apps);
            result.put("totalServices", services);
            result.put("healthyServices", healthy);
            result.put("degradedServices", degraded);
            result.put("criticalServices", critical);
            result.put("openIncidents", openIncidents);
            result.put("pendingApprovals", pendingApprovals);
            result.put("activeInvestigations", activeInvestigations);
            result.put("serviceAvailabilityPct", avgAvail);
            result.put("mttdSeconds", avgMttd.intValue());
            result.put("mttrSeconds", avgMttr.intValue());
            return result;
        }));
    }

    @GetMapping("/metrics")
    @PreAuthorize("hasAuthority('VIEW_DASHBOARD') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<List<Map<String, Object>>> metrics(
            @RequestParam(required = false) UUID serviceId,
            @RequestParam(required = false) String metricName
    ) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            StringBuilder sql = new StringBuilder("""
                    SELECT id, service_id, metric_name, metric_value, unit, recorded_at, is_synthetic
                    FROM metric_snapshots WHERE organization_id = :tid
                    """);
            if (serviceId != null) sql.append(" AND service_id = :sid");
            if (metricName != null && !metricName.isBlank()) sql.append(" AND metric_name = :mname");
            sql.append(" ORDER BY recorded_at DESC LIMIT 300");
            var q = em.createNativeQuery(sql.toString()).setParameter("tid", tid);
            if (serviceId != null) q.setParameter("sid", serviceId);
            if (metricName != null && !metricName.isBlank()) q.setParameter("mname", metricName);
            List<Object[]> rows = q.getResultList();
            return rows.stream().map(r -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r[0]); m.put("serviceId", r[1]); m.put("metricName", r[2]);
                m.put("value", r[3]); m.put("unit", r[4]); m.put("recordedAt", r[5]); m.put("isSynthetic", r[6]);
                return m;
            }).toList();
        }));
    }

    @GetMapping("/alerts")
    @PreAuthorize("hasAuthority('VIEW_INCIDENTS') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<List<Map<String, Object>>> alerts(@RequestParam(required = false) String status) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            String sql = "SELECT id, service_id, title, severity, status, metric_name, observed_value, expected_baseline, detection_method, first_seen_at, is_synthetic "
                    + "FROM alerts WHERE organization_id = :tid"
                    + (status != null && !status.isBlank() ? " AND status = :st" : "")
                    + " ORDER BY last_seen_at DESC LIMIT 200";
            var q = em.createNativeQuery(sql).setParameter("tid", tid);
            if (status != null && !status.isBlank()) q.setParameter("st", status.toUpperCase());
            List<Object[]> rows = q.getResultList();
            return rows.stream().map(r -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r[0]); m.put("serviceId", r[1]); m.put("title", r[2]);
                m.put("severity", r[3]); m.put("status", r[4]); m.put("metricName", r[5]);
                m.put("observedValue", r[6]); m.put("expectedBaseline", r[7]);
                m.put("detectionMethod", r[8]); m.put("firstSeenAt", r[9]); m.put("isSynthetic", r[10]);
                return m;
            }).toList();
        }));
    }

    @GetMapping("/logs")
    @PreAuthorize("hasAuthority('VIEW_LOGS') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<List<Map<String, Object>>> logs(
            @RequestParam(required = false) String traceId,
            @RequestParam(required = false) String level,
            @RequestParam(required = false) String q
    ) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            StringBuilder sql = new StringBuilder("""
                    SELECT id, service_id, trace_id, span_id, level, message, logged_at, is_synthetic
                    FROM log_records WHERE organization_id = :tid
                    """);
            if (traceId != null && !traceId.isBlank()) sql.append(" AND trace_id = :traceId");
            if (level != null && !level.isBlank()) sql.append(" AND level = :level");
            if (q != null && !q.isBlank()) sql.append(" AND LOWER(message) LIKE :q");
            sql.append(" ORDER BY logged_at DESC LIMIT 250");
            var query = em.createNativeQuery(sql.toString()).setParameter("tid", tid);
            if (traceId != null && !traceId.isBlank()) query.setParameter("traceId", traceId);
            if (level != null && !level.isBlank()) query.setParameter("level", level.toUpperCase());
            if (q != null && !q.isBlank()) query.setParameter("q", "%" + q.toLowerCase() + "%");
            List<Object[]> rows = query.getResultList();
            return rows.stream().map(r -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r[0]); m.put("serviceId", r[1]); m.put("traceId", r[2]);
                m.put("spanId", r[3]); m.put("level", r[4]); m.put("message", r[5]);
                m.put("loggedAt", r[6]); m.put("isSynthetic", r[7]);
                return m;
            }).toList();
        }));
    }

    @GetMapping("/traces")
    @PreAuthorize("hasAuthority('VIEW_TRACES') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<List<Map<String, Object>>> traces(@RequestParam(required = false) String traceId) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            String sql = "SELECT id, service_id, trace_id, span_id, parent_span_id, operation_name, duration_ms, status_code, started_at, is_synthetic "
                    + "FROM trace_records WHERE organization_id = :tid"
                    + (traceId != null && !traceId.isBlank() ? " AND trace_id = :traceId" : "")
                    + " ORDER BY started_at ASC LIMIT 300";
            var q = em.createNativeQuery(sql).setParameter("tid", tid);
            if (traceId != null && !traceId.isBlank()) q.setParameter("traceId", traceId);
            List<Object[]> rows = q.getResultList();
            return rows.stream().map(r -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r[0]); m.put("serviceId", r[1]); m.put("traceId", r[2]);
                m.put("spanId", r[3]); m.put("parentSpanId", r[4]); m.put("operationName", r[5]);
                m.put("durationMs", r[6]); m.put("statusCode", r[7]); m.put("startedAt", r[8]);
                m.put("isSynthetic", r[9]);
                return m;
            }).toList();
        }));
    }

    private long countSql(String sql, UUID tid) {
        return ((Number) em.createNativeQuery(sql).setParameter("tid", tid).getSingleResult()).longValue();
    }
}
