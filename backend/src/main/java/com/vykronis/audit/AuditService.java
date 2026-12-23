package com.vykronis.audit;

import com.vykronis.common.TenantContext;
import com.vykronis.security.AuthPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.UUID;

@Service
public class AuditService {
    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    public AuditLog record(UUID organizationId, String action, String resourceType, String resourceId,
                           String outcome, Map<String, Object> details) {
        AuditLog entry = new AuditLog();
        entry.setOrganizationId(organizationId);
        entry.setAction(action);
        entry.setResourceType(resourceType);
        entry.setResourceId(resourceId);
        entry.setOutcome(outcome);
        entry.setCorrelationId(TenantContext.getCorrelationId());
        entry.setDetails(details);

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof AuthPrincipal p) {
            entry.setActorId(p.userId());
            entry.setActorEmail(p.email());
            entry.setActorType("USER");
        } else {
            entry.setActorType("SYSTEM");
            entry.setActorEmail("system@vykronis.local");
        }
        return repository.save(entry);
    }

    public Page<AuditLog> listForTenant(UUID organizationId, String actionFilter, Pageable pageable) {
        if (actionFilter != null && !actionFilter.isBlank()) {
            return repository.findByOrganizationIdAndActionContainingIgnoreCaseOrderByOccurredAtDesc(
                    organizationId, actionFilter.trim(), pageable);
        }
        return repository.findByOrganizationIdOrderByOccurredAtDesc(organizationId, pageable);
    }
}
