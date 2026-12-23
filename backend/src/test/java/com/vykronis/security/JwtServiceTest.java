package com.vykronis.security;

import org.junit.jupiter.api.Test;
import java.util.Base64;
import java.util.Set;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {
    private static final String SECRET = Base64.getEncoder().encodeToString("vykronis-test-secret-key-at-least-32-bytes!".getBytes());

    @Test
    void roundTripsAccessTokenWithTenantAndRoles() {
        JwtService svc = new JwtService(SECRET, "https://auth.vykronis.local", "vykronis-api", 900, 604800);
        UUID userId = UUID.randomUUID();
        UUID orgId = UUID.randomUUID();
        UUID sessionId = UUID.randomUUID();
        AuthPrincipal principal = new AuthPrincipal(userId, "sre@vykronis.demo", "Marcus Chen",
                orgId, sessionId, Set.of("SRE_ENGINEER"), Set.of("VIEW_INCIDENTS", "APPROVE_REMEDIATION"));

        String token = svc.generateAccessToken(principal);
        AuthPrincipal parsed = svc.parseAccessToken(token);

        assertEquals(userId, parsed.userId());
        assertEquals(orgId, parsed.organizationId());
        assertEquals(sessionId, parsed.sessionId());
        assertTrue(parsed.roles().contains("SRE_ENGINEER"));
        assertTrue(parsed.hasPermission("APPROVE_REMEDIATION"));
    }

    @Test
    void hashesRefreshTokensDeterministically() {
        JwtService svc = new JwtService(SECRET, "https://auth.vykronis.local", "vykronis-api", 900, 604800);
        String raw = svc.generateOpaqueRefreshToken();
        assertNotEquals(raw, svc.hashToken(raw));
        assertEquals(svc.hashToken(raw), svc.hashToken(raw));
    }
}
