package com.vykronis.common;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;
import java.util.function.Supplier;

/**
 * Applies PostgreSQL transaction-scoped Row Level Security tenant context using SET LOCAL.
 * Because SET LOCAL is strictly bound to the current transaction, pooled connections can never
 * leak tenant state across requests.
 */
@Service
public class TenantTransactionService {
    @PersistenceContext
    private EntityManager entityManager;

    @Transactional
    public <T> T executeInTenant(UUID tenantId, Supplier<T> action) {
        if (tenantId == null) {
            throw ApiException.unauthorized("Tenant ID is required");
        }
        entityManager.createNativeQuery("SELECT set_config('app.current_tenant_id', :tid, true)")
                .setParameter("tid", tenantId.toString())
                .getSingleResult();
        return action.get();
    }

    @Transactional
    public void runInTenant(UUID tenantId, Runnable action) {
        executeInTenant(tenantId, () -> {
            action.run();
            return null;
        });
    }

    @Transactional
    public <T> T executeBypassRlsForSystem(Supplier<T> action) {
        entityManager.createNativeQuery("SELECT set_config('app.bypass_rls', 'true', true)")
                .getSingleResult();
        return action.get();
    }
}
