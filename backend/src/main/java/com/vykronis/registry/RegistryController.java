package com.vykronis.registry;

import com.vykronis.audit.AuditService;
import com.vykronis.common.ApiException;
import com.vykronis.common.ApiResponse;
import com.vykronis.common.TenantContext;
import com.vykronis.common.TenantTransactionService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class RegistryController {
    private final ApplicationRepository appRepo;
    private final ServiceRepository svcRepo;
    private final TenantTransactionService tenantTx;
    private final AuditService auditService;

    @PersistenceContext
    private EntityManager em;

    public RegistryController(ApplicationRepository appRepo, ServiceRepository svcRepo,
                              TenantTransactionService tenantTx, AuditService auditService) {
        this.appRepo = appRepo;
        this.svcRepo = svcRepo;
        this.tenantTx = tenantTx;
        this.auditService = auditService;
    }

    public record AppReq(@NotBlank String name, String description, String ownerTeam, String criticality, String repoUrl) {}
    public record SvcReq(@NotNull UUID applicationId, @NotNull UUID environmentId, @NotBlank String name,
                         String serviceType, String language, String version, String ownerEmail) {}

    @GetMapping("/applications")
    @PreAuthorize("hasAuthority('VIEW_SERVICES') or hasRole('SUPER_ADMIN')")
    public ApiResponse<List<Application>> listApps() {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> appRepo.findByOrganizationIdOrderByNameAsc(tid)));
    }

    @PostMapping("/applications")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('MANAGE_SERVICES') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Application> createApp(@Valid @RequestBody AppReq req) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            Application a = new Application();
            a.setOrganizationId(tid);
            a.setName(req.name().trim());
            a.setSlug(slugify(req.name()));
            a.setDescription(req.description());
            a.setOwnerTeam(req.ownerTeam());
            if (req.criticality() != null) a.setCriticality(req.criticality());
            a.setRepoUrl(req.repoUrl());
            a = appRepo.save(a);
            auditService.record(tid, "APPLICATION_CREATED", "APPLICATION", a.getId().toString(), "SUCCESS", Map.of("name", a.getName()));
            return a;
        }));
    }

    @GetMapping("/applications/{id}")
    @PreAuthorize("hasAuthority('VIEW_SERVICES') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Application> getApp(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () ->
                appRepo.findByIdAndOrganizationId(id, tid).orElseThrow(() -> ApiException.notFound("Application not found"))));
    }

    @PutMapping("/applications/{id}")
    @PreAuthorize("hasAuthority('MANAGE_SERVICES') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Application> updateApp(@PathVariable UUID id, @Valid @RequestBody AppReq req) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            Application a = appRepo.findByIdAndOrganizationId(id, tid)
                    .orElseThrow(() -> ApiException.notFound("Application not found"));
            a.setName(req.name().trim());
            a.setDescription(req.description());
            a.setOwnerTeam(req.ownerTeam());
            if (req.criticality() != null) a.setCriticality(req.criticality());
            a.setRepoUrl(req.repoUrl());
            a.setUpdatedAt(Instant.now());
            return appRepo.save(a);
        }));
    }

    @DeleteMapping("/applications/{id}")
    @PreAuthorize("hasAuthority('MANAGE_SERVICES') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Void> deleteApp(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        tenantTx.runInTenant(tid, () -> {
            Application a = appRepo.findByIdAndOrganizationId(id, tid)
                    .orElseThrow(() -> ApiException.notFound("Application not found"));
            appRepo.delete(a);
            auditService.record(tid, "APPLICATION_DELETED", "APPLICATION", id.toString(), "SUCCESS", Map.of());
        });
        return ApiResponse.ok(null, "Application deleted");
    }

    @GetMapping("/services")
    @PreAuthorize("hasAuthority('VIEW_SERVICES') or hasRole('SUPER_ADMIN')")
    public ApiResponse<List<ServiceEntity>> listServices(@RequestParam(required = false) UUID applicationId) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () ->
                applicationId != null
                        ? svcRepo.findByOrganizationIdAndApplicationId(tid, applicationId)
                        : svcRepo.findByOrganizationIdOrderByNameAsc(tid)));
    }

    @PostMapping("/services")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('MANAGE_SERVICES') or hasRole('SUPER_ADMIN')")
    public ApiResponse<ServiceEntity> createService(@Valid @RequestBody SvcReq req) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            appRepo.findByIdAndOrganizationId(req.applicationId(), tid)
                    .orElseThrow(() -> ApiException.notFound("Application not found in tenant"));
            ServiceEntity s = new ServiceEntity();
            s.setOrganizationId(tid);
            s.setApplicationId(req.applicationId());
            s.setEnvironmentId(req.environmentId());
            s.setName(req.name().trim());
            s.setSlug(slugify(req.name()));
            if (req.serviceType() != null) s.setServiceType(req.serviceType());
            s.setLanguage(req.language());
            s.setVersion(req.version());
            s.setOwnerEmail(req.ownerEmail());
            s = svcRepo.save(s);
            auditService.record(tid, "SERVICE_CREATED", "SERVICE", s.getId().toString(), "SUCCESS", Map.of("name", s.getName()));
            return s;
        }));
    }

    @GetMapping("/services/{id}")
    @PreAuthorize("hasAuthority('VIEW_SERVICES') or hasRole('SUPER_ADMIN')")
    public ApiResponse<ServiceEntity> getService(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () ->
                svcRepo.findByIdAndOrganizationId(id, tid).orElseThrow(() -> ApiException.notFound("Service not found"))));
    }

    @GetMapping("/services/{id}/health")
    @PreAuthorize("hasAuthority('VIEW_SERVICES') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, Object>> getServiceHealth(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            ServiceEntity s = svcRepo.findByIdAndOrganizationId(id, tid)
                    .orElseThrow(() -> ApiException.notFound("Service not found"));
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("serviceId", s.getId());
            m.put("name", s.getName());
            m.put("healthStatus", s.getHealthStatus());
            m.put("availabilityPct", s.getAvailabilityPct());
            m.put("cpuPct", s.getCpuPct());
            m.put("memoryPct", s.getMemoryPct());
            m.put("requestRateRps", s.getRequestRateRps());
            m.put("errorRatePct", s.getErrorRatePct());
            m.put("latencyP95Ms", s.getLatencyP95Ms());
            m.put("dbPoolUsedPct", s.getDbPoolUsedPct());
            m.put("updatedAt", s.getUpdatedAt());
            return m;
        }));
    }

    @GetMapping("/services/{id}/metrics")
    @PreAuthorize("hasAuthority('VIEW_SERVICES') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<List<Object[]>> getServiceMetrics(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () ->
                em.createNativeQuery("""
                        SELECT metric_name, metric_value, unit, recorded_at, is_synthetic
                        FROM metric_snapshots
                        WHERE organization_id = :tid AND service_id = :sid
                        ORDER BY recorded_at DESC LIMIT 200
                        """)
                        .setParameter("tid", tid)
                        .setParameter("sid", id)
                        .getResultList()));
    }

    @GetMapping("/services/{id}/dependencies")
    @PreAuthorize("hasAuthority('VIEW_SERVICES') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<List<Map<String, Object>>> getServiceDependencies(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            List<Object[]> rows = em.createNativeQuery("""
                    SELECT sd.id, sd.source_service_id, sd.target_service_id, sd.protocol,
                           sd.dependency_type, sd.avg_latency_ms, sd.error_rate_pct, sd.is_critical_path
                    FROM service_dependencies sd
                    WHERE sd.organization_id = :tid AND (sd.source_service_id = :sid OR sd.target_service_id = :sid)
                    """)
                    .setParameter("tid", tid)
                    .setParameter("sid", id)
                    .getResultList();
            return rows.stream().map(r -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r[0]);
                m.put("sourceServiceId", r[1]);
                m.put("targetServiceId", r[2]);
                m.put("protocol", r[3]);
                m.put("dependencyType", r[4]);
                m.put("avgLatencyMs", r[5]);
                m.put("errorRatePct", r[6]);
                m.put("isCriticalPath", r[7]);
                return m;
            }).toList();
        }));
    }

    private String slugify(String s) {
        return s.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
    }
}
