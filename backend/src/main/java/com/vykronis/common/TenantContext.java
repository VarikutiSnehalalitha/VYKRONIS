package com.vykronis.common;

import java.util.UUID;

/**
 * Thread-local tenant and correlation context populated ONLY from validated JWT authentication
 * (never directly trusted from unverified frontend headers).
 */
public final class TenantContext {
    private static final ThreadLocal<UUID> CURRENT_TENANT = new ThreadLocal<>();
    private static final ThreadLocal<UUID> CURRENT_USER = new ThreadLocal<>();
    private static final ThreadLocal<String> CORRELATION_ID = new ThreadLocal<>();

    private TenantContext() {}

    public static void setTenantId(UUID tenantId) { CURRENT_TENANT.set(tenantId); }
    public static UUID getTenantId() { return CURRENT_TENANT.get(); }

    public static UUID requireTenantId() {
        UUID id = CURRENT_TENANT.get();
        if (id == null) {
            throw ApiException.unauthorized("Authenticated tenant context is required");
        }
        return id;
    }

    public static void setUserId(UUID userId) { CURRENT_USER.set(userId); }
    public static UUID getUserId() { return CURRENT_USER.get(); }

    public static void setCorrelationId(String id) { CORRELATION_ID.set(id); }
    public static String getCorrelationId() {
        String id = CORRELATION_ID.get();
        return id != null ? id : "none";
    }

    public static void clear() {
        CURRENT_TENANT.remove();
        CURRENT_USER.remove();
        CORRELATION_ID.remove();
    }
}
