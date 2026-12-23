package com.vykronis.audit;

import com.vykronis.common.ApiResponse;
import com.vykronis.common.PageResponse;
import com.vykronis.common.TenantContext;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/audit-logs")
public class AuditController {
    private final AuditService auditService;

    public AuditController(AuditService auditService) {
        this.auditService = auditService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_AUDIT_LOGS') or hasRole('SUPER_ADMIN')")
    public ApiResponse<PageResponse<AuditLog>> list(
            @RequestParam(required = false) String action,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        var result = auditService.listForTenant(
                TenantContext.requireTenantId(),
                action,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 200))
        );
        return ApiResponse.ok(PageResponse.from(result));
    }
}
