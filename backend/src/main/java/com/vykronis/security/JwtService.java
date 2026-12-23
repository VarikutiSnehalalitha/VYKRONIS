package com.vykronis.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.*;

@Service
public class JwtService {
    private final SecretKey signingKey;
    private final String issuer;
    private final String audience;
    private final long accessTtlSeconds;
    private final long refreshTtlSeconds;
    private final SecureRandom secureRandom = new SecureRandom();

    public JwtService(
            @Value("${vykronis.jwt.secret}") String base64Secret,
            @Value("${vykronis.jwt.issuer}") String issuer,
            @Value("${vykronis.jwt.audience}") String audience,
            @Value("${vykronis.jwt.access-token-ttl-seconds:900}") long accessTtlSeconds,
            @Value("${vykronis.jwt.refresh-token-ttl-seconds:604800}") long refreshTtlSeconds
    ) {
        byte[] keyBytes;
        try {
            keyBytes = Base64.getDecoder().decode(base64Secret);
        } catch (IllegalArgumentException ex) {
            keyBytes = base64Secret.getBytes(StandardCharsets.UTF_8);
        }
        if (keyBytes.length < 32) {
            throw new IllegalArgumentException("JWT secret must be at least 256 bits (32 bytes)");
        }
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.issuer = issuer;
        this.audience = audience;
        this.accessTtlSeconds = accessTtlSeconds;
        this.refreshTtlSeconds = refreshTtlSeconds;
    }

    public String generateAccessToken(AuthPrincipal principal) {
        Instant now = Instant.now();
        return Jwts.builder()
                .issuer(issuer)
                .audience().add(audience).and()
                .subject(principal.userId().toString())
                .claim("email", principal.email())
                .claim("name", principal.fullName())
                .claim("orgId", principal.organizationId().toString())
                .claim("sid", principal.sessionId().toString())
                .claim("roles", principal.roles())
                .claim("perms", principal.permissions())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(accessTtlSeconds)))
                .signWith(signingKey)
                .compact();
    }

    @SuppressWarnings("unchecked")
    public AuthPrincipal parseAccessToken(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(signingKey)
                .requireIssuer(issuer)
                .requireAudience(audience)
                .build()
                .parseSignedClaims(token)
                .getPayload();

        UUID userId = UUID.fromString(claims.getSubject());
        UUID orgId = UUID.fromString(claims.get("orgId", String.class));
        UUID sessionId = UUID.fromString(claims.get("sid", String.class));
        String email = claims.get("email", String.class);
        String name = claims.get("name", String.class);
        List<String> roles = claims.get("roles", List.class);
        List<String> perms = claims.get("perms", List.class);

        return new AuthPrincipal(
                userId, email, name, orgId, sessionId,
                roles == null ? Set.of() : Set.copyOf(roles),
                perms == null ? Set.of() : Set.copyOf(perms)
        );
    }

    public String generateOpaqueRefreshToken() {
        byte[] bytes = new byte[48];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public String hashToken(String rawToken) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }

    public long getAccessTtlSeconds() { return accessTtlSeconds; }
    public long getRefreshTtlSeconds() { return refreshTtlSeconds; }
}
