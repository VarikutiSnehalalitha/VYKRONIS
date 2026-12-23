package com.vykronis.integration;

import com.vykronis.common.ApiResponse;
import com.vykronis.common.TenantContext;
import com.vykronis.common.TenantTransactionService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.*;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {
    private final TenantTransactionService tenantTx;

    @PersistenceContext
    private EntityManager em;

    public ReportController(TenantTransactionService tenantTx) {
        this.tenantTx = tenantTx;
    }

    @GetMapping("/incidents")
    @PreAuthorize("hasAuthority('VIEW_DASHBOARD') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<Map<String, Object>> incidentReport() {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            List<Object[]> bySeverity = em.createNativeQuery("""
                    SELECT severity, COUNT(*) FROM incidents WHERE organization_id = :tid GROUP BY severity ORDER BY severity
                    """).setParameter("tid", tid).getResultList();
            List<Object[]> byScenario = em.createNativeQuery("""
                    SELECT COALESCE(scenario_type, 'OTHER'), COUNT(*) FROM incidents WHERE organization_id = :tid GROUP BY scenario_type
                    """).setParameter("tid", tid).getResultList();
            return Map.<String, Object>of("bySeverity", bySeverity, "byScenario", byScenario);
        }));
    }

    @GetMapping("/reliability")
    @PreAuthorize("hasAuthority('VIEW_DASHBOARD') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, Object>> reliabilityReport() {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            Number avail = (Number) em.createNativeQuery("SELECT COALESCE(AVG(availability_pct), 99.95) FROM services WHERE organization_id = :tid")
                    .setParameter("tid", tid).getSingleResult();
            Number mttd = (Number) em.createNativeQuery("SELECT COALESCE(AVG(mttd_seconds), 0) FROM incidents WHERE organization_id = :tid")
                    .setParameter("tid", tid).getSingleResult();
            Number mttr = (Number) em.createNativeQuery("SELECT COALESCE(AVG(mttr_seconds), 0) FROM incidents WHERE organization_id = :tid AND mttr_seconds IS NOT NULL")
                    .setParameter("tid", tid).getSingleResult();
            return Map.<String, Object>of(
                    "avgAvailabilityPct", avail,
                    "avgMttdSeconds", mttd.intValue(),
                    "avgMttrSeconds", mttr.intValue()
            );
        }));
    }

    @GetMapping("/remediation")
    @PreAuthorize("hasAuthority('VIEW_DASHBOARD') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<Map<String, Object>> remediationReport() {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            List<Object[]> rows = em.createNativeQuery("""
                    SELECT status, COUNT(*) FROM remediation_plans WHERE organization_id = :tid GROUP BY status
                    """).setParameter("tid", tid).getResultList();
            return Map.<String, Object>of("byStatus", rows);
        }));
    }

    @PostMapping("/export")
    @PreAuthorize("hasAuthority('EXPORT_REPORTS') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ResponseEntity<byte[]> exportCsv() {
        UUID tid = TenantContext.requireTenantId();
        String csv = tenantTx.executeInTenant(tid, () -> {
            List<Object[]> rows = em.createNativeQuery("""
                    SELECT incident_key, title, severity, status, COALESCE(scenario_type, ''), detected_at
                    FROM incidents WHERE organization_id = :tid ORDER BY detected_at DESC
                    """).setParameter("tid", tid).getResultList();
            StringBuilder sb = new StringBuilder("incident_key,title,severity,status,scenario_type,detected_at\n");
            for (Object[] r : rows) {
                sb.append(r[0]).append(",\"")
                  .append(String.valueOf(r[1]).replace("\"", "\"\"")).append("\",")
                  .append(r[2]).append(",").append(r[3]).append(",").append(r[4]).append(",").append(r[5]).append("\n");
            }
            return sb.toString();
        });
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=vykronis-incidents-report.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }
}
