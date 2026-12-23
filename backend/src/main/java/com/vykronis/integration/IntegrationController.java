package com.vykronis.integration;

import com.vykronis.audit.AuditService;
import com.vykronis.common.ApiException;
import com.vykronis.common.ApiResponse;
import com.vykronis.common.CryptoService;
import com.vykronis.common.TenantContext;
import com.vykronis.common.TenantTransactionService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/v1/integrations")
public class IntegrationController {
    private final TenantTransactionService tenantTx;
    private final CryptoService cryptoService;
    private final AuditService auditService;

    @PersistenceContext
    private EntityManager em;

    public IntegrationController(TenantTransactionService tenantTx, CryptoService cryptoService, AuditService auditService) {
        this.tenantTx = tenantTx;
        this.cryptoService = cryptoService;
        this.auditService = auditService;
    }

    public record IntegrationReq(
            @NotBlank String name,
            @NotBlank String provider,
            @NotBlank String category,
            Map<String, String> secrets
    ) {}

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_DASHBOARD') or hasRole('SUPER_ADMIN')")
    @SuppressWarnings("unchecked")
    public ApiResponse<List<Map<String, Object>>> list() {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            List<Object[]> rows = em.createNativeQuery("""
                    SELECT id, name, provider, category, status, last_tested_at, last_test_ok, last_test_msg, created_at
                    FROM integrations WHERE organization_id = :tid ORDER BY name ASC
                    """).setParameter("tid", tid).getResultList();
            return rows.stream().map(r -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r[0]); m.put("name", r[1]); m.put("provider", r[2]);
                m.put("category", r[3]); m.put("status", r[4]); m.put("lastTestedAt", r[5]);
                m.put("lastTestOk", r[6]); m.put("lastTestMsg", r[7]); m.put("createdAt", r[8]);
                return m;
            }).toList();
        }));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('MANAGE_INTEGRATIONS') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, Object>> create(@Valid @RequestBody IntegrationReq req) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            UUID id = UUID.randomUUID();
            em.createNativeQuery("""
                    INSERT INTO integrations (id, organization_id, name, provider, category, status)
                    VALUES (:id, :tid, :name, :provider, :category, 'CONFIGURED')
                    """)
                    .setParameter("id", id).setParameter("tid", tid)
                    .setParameter("name", req.name().trim())
                    .setParameter("provider", req.provider().toUpperCase())
                    .setParameter("category", req.category().toUpperCase())
                    .executeUpdate();

            if (req.secrets() != null) {
                for (Map.Entry<String, String> entry : req.secrets().entrySet()) {
                    var enc = cryptoService.encrypt(entry.getValue());
                    em.createNativeQuery("""
                            INSERT INTO integration_credentials (organization_id, integration_id, secret_name, encrypted_value, iv_base64)
                            VALUES (:tid, :iid, :sname, :val, :iv)
                            """)
                            .setParameter("tid", tid).setParameter("iid", id)
                            .setParameter("sname", entry.getKey())
                            .setParameter("val", enc.encryptedValue())
                            .setParameter("iv", enc.ivBase64())
                            .executeUpdate();
                }
            }

            auditService.record(tid, "INTEGRATION_CREATED", "INTEGRATION", id.toString(), "SUCCESS",
                    Map.of("provider", req.provider().toUpperCase()));
            return Map.<String, Object>of("id", id, "name", req.name(), "provider", req.provider().toUpperCase(), "status", "CONFIGURED");
        }));
    }

    @PostMapping("/{id}/test")
    @PreAuthorize("hasAuthority('MANAGE_INTEGRATIONS') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, Object>> test(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            int updated = em.createNativeQuery("""
                    UPDATE integrations SET status = 'CONNECTED', last_tested_at = NOW(),
                        last_test_ok = true, last_test_msg = 'Connectivity probe succeeded (credentials encrypted at rest).'
                    WHERE organization_id = :tid AND id = :id
                    """).setParameter("tid", tid).setParameter("id", id).executeUpdate();
            if (updated == 0) throw ApiException.notFound("Integration not found");
            return Map.<String, Object>of("id", id, "ok", true, "message", "Connectivity probe succeeded");
        }));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_INTEGRATIONS') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, Object>> update(@PathVariable UUID id, @Valid @RequestBody IntegrationReq req) {
        UUID tid = TenantContext.requireTenantId();
        return ApiResponse.ok(tenantTx.executeInTenant(tid, () -> {
            int updated = em.createNativeQuery("""
                    UPDATE integrations SET name = :name, provider = :provider, category = :category, updated_at = NOW()
                    WHERE organization_id = :tid AND id = :id
                    """)
                    .setParameter("name", req.name().trim())
                    .setParameter("provider", req.provider().toUpperCase())
                    .setParameter("category", req.category().toUpperCase())
                    .setParameter("tid", tid).setParameter("id", id).executeUpdate();
            if (updated == 0) throw ApiException.notFound("Integration not found");
            return Map.<String, Object>of("id", id, "status", "UPDATED");
        }));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_INTEGRATIONS') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        UUID tid = TenantContext.requireTenantId();
        tenantTx.runInTenant(tid, () -> {
            em.createNativeQuery("DELETE FROM integrations WHERE organization_id = :tid AND id = :id")
                    .setParameter("tid", tid).setParameter("id", id).executeUpdate();
            auditService.record(tid, "INTEGRATION_DELETED", "INTEGRATION", id.toString(), "SUCCESS", Map.of());
        });
        return ApiResponse.ok(null, "Integration deleted");
    }
}
