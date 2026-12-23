package com.vykronis.identity;

import com.vykronis.audit.AuditService;
import com.vykronis.common.ApiException;
import com.vykronis.common.TenantTransactionService;
import com.vykronis.identity.AuthDtos.*;
import com.vykronis.security.AuthPrincipal;
import com.vykronis.security.JwtService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class AuthService {
    private final UserRepository userRepo;
    private final OrganizationRepository orgRepo;
    private final OrganizationMembershipRepository membershipRepo;
    private final SessionRepository sessionRepo;
    private final RefreshTokenRepository refreshTokenRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditService auditService;
    private final TenantTransactionService tenantTx;

    @PersistenceContext
    private EntityManager em;

    public AuthService(
            UserRepository userRepo,
            OrganizationRepository orgRepo,
            OrganizationMembershipRepository membershipRepo,
            SessionRepository sessionRepo,
            RefreshTokenRepository refreshTokenRepo,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuditService auditService,
            TenantTransactionService tenantTx
    ) {
        this.userRepo = userRepo;
        this.orgRepo = orgRepo;
        this.membershipRepo = membershipRepo;
        this.sessionRepo = sessionRepo;
        this.refreshTokenRepo = refreshTokenRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditService = auditService;
        this.tenantTx = tenantTx;
    }

    @Transactional
    public AuthTokensResponse register(RegisterRequest req, String ip, String userAgent) {
        if (userRepo.existsByEmailIgnoreCase(req.email())) {
            throw ApiException.conflict("An account with this email already exists");
        }
        String slug = slugify(req.organizationName());
        if (orgRepo.existsBySlug(slug)) {
            slug = slug + "-" + UUID.randomUUID().toString().substring(0, 6);
        }

        Organization org = new Organization();
        org.setName(req.organizationName().trim());
        org.setSlug(slug);
        org.setStatus("ACTIVE");
        org = orgRepo.save(org);

        User user = new User();
        user.setEmail(req.email().trim().toLowerCase(Locale.ROOT));
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setFullName(req.fullName().trim());
        user.setStatus("ACTIVE");
        user.setLastLoginAt(Instant.now());
        user = userRepo.save(user);

        OrganizationMembership membership = new OrganizationMembership();
        membership.setOrganizationId(org.getId());
        membership.setUserId(user.getId());
        membership.setDefault(true);
        membership.setStatus("ACTIVE");
        membershipRepo.save(membership);

        assignRole(org.getId(), user.getId(), "ORGANIZATION_ADMIN");
        createDefaultEnvironment(org.getId());

        AuthTokensResponse tokens = issueSessionAndTokens(user, org, ip, userAgent);
        Organization finalOrg = org;
        tenantTx.runInTenant(finalOrg.getId(), () ->
                auditService.record(finalOrg.getId(), "AUTH_REGISTER", "ORGANIZATION", finalOrg.getId().toString(),
                        "SUCCESS", Map.of("email", maskEmail(req.email()))));
        return tokens;
    }

    @Transactional
    public AuthTokensResponse login(LoginRequest req, String ip, String userAgent) {
        User user = userRepo.findByEmailIgnoreCase(req.email())
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password"));
        if (!"ACTIVE".equals(user.getStatus()) || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password");
        }

        List<OrganizationMembership> memberships = membershipRepo.findByUserIdAndStatus(user.getId(), "ACTIVE");
        if (memberships.isEmpty()) {
            throw ApiException.forbidden("User has no active organization memberships");
        }

        UUID targetOrgId = req.organizationId() != null
                ? memberships.stream()
                    .filter(m -> m.getOrganizationId().equals(req.organizationId()))
                    .map(OrganizationMembership::getOrganizationId)
                    .findFirst()
                    .orElseThrow(() -> ApiException.forbidden("Access denied to requested organization"))
                : memberships.stream()
                    .filter(OrganizationMembership::isDefault)
                    .map(OrganizationMembership::getOrganizationId)
                    .findFirst()
                    .orElse(memberships.get(0).getOrganizationId());

        Organization org = orgRepo.findById(targetOrgId)
                .orElseThrow(() -> ApiException.notFound("Organization not found"));
        user.setLastLoginAt(Instant.now());
        userRepo.save(user);

        return issueSessionAndTokens(user, org, ip, userAgent);
    }

    @Transactional
    public AuthTokensResponse refresh(RefreshRequest req) {
        String hash = jwtService.hashToken(req.refreshToken());
        RefreshToken existing = refreshTokenRepo.findByTokenHash(hash)
                .orElseThrow(() -> ApiException.unauthorized("Invalid refresh token"));

        // Detect refresh token reuse -> revoke entire token family!
        if (existing.isRevoked()) {
            refreshTokenRepo.revokeFamily(existing.getFamilyId());
            sessionRepo.findById(existing.getSessionId()).ifPresent(s -> {
                s.setRevoked(true);
                s.setRevokedAt(Instant.now());
                sessionRepo.save(s);
            });
            throw ApiException.unauthorized("Refresh token reuse detected; session revoked");
        }

        if (existing.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.unauthorized("Refresh token expired");
        }

        Session session = sessionRepo.findById(existing.getSessionId())
                .orElseThrow(() -> ApiException.unauthorized("Session not found"));
        if (session.isRevoked() || session.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.unauthorized("Session revoked or expired");
        }

        User user = userRepo.findById(existing.getUserId())
                .orElseThrow(() -> ApiException.unauthorized("User not found"));
        Organization org = orgRepo.findById(session.getOrganizationId())
                .orElseThrow(() -> ApiException.unauthorized("Organization not found"));

        // Rotate refresh token
        String nextRaw = jwtService.generateOpaqueRefreshToken();
        RefreshToken next = new RefreshToken();
        next.setSessionId(session.getId());
        next.setUserId(user.getId());
        next.setFamilyId(existing.getFamilyId());
        next.setTokenHash(jwtService.hashToken(nextRaw));
        next.setExpiresAt(Instant.now().plusSeconds(jwtService.getRefreshTtlSeconds()));
        next = refreshTokenRepo.save(next);

        existing.setRevoked(true);
        existing.setReplacedBy(next.getId());
        refreshTokenRepo.save(existing);

        session.setLastActiveAt(Instant.now());
        sessionRepo.save(session);

        AuthPrincipal principal = buildPrincipal(user, org.getId(), session.getId());
        String accessToken = jwtService.generateAccessToken(principal);
        return new AuthTokensResponse(accessToken, nextRaw, "Bearer", jwtService.getAccessTtlSeconds(),
                new UserProfileResponse(user.getId(), user.getEmail(), user.getFullName(),
                        org.getId(), org.getName(), principal.roles(), principal.permissions()));
    }

    @Transactional
    public void logout(AuthPrincipal principal) {
        if (principal == null) return;
        sessionRepo.findById(principal.sessionId()).ifPresent(s -> {
            s.setRevoked(true);
            s.setRevokedAt(Instant.now());
            sessionRepo.save(s);
        });
        refreshTokenRepo.revokeBySession(principal.sessionId());
    }

    @Transactional
    public void requestPasswordReset(String email) {
        // Always succeed to prevent email enumeration attacks.
        userRepo.findByEmailIgnoreCase(email).ifPresent(user -> {
            String rawToken = jwtService.generateOpaqueRefreshToken();
            user.setPasswordResetToken(jwtService.hashToken(rawToken));
            user.setPasswordResetExp(Instant.now().plusSeconds(1800));
            userRepo.save(user);
        });
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        String hashed = jwtService.hashToken(req.token());
        User user = userRepo.findByPasswordResetToken(hashed)
                .orElseThrow(() -> ApiException.badRequest("Invalid or expired password reset token"));
        if (user.getPasswordResetExp() == null || user.getPasswordResetExp().isBefore(Instant.now())) {
            throw ApiException.badRequest("Password reset token has expired");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setPasswordResetToken(null);
        user.setPasswordResetExp(null);
        userRepo.save(user);
        sessionRepo.findByUserIdAndRevokedFalse(user.getId()).forEach(s -> {
            s.setRevoked(true);
            s.setRevokedAt(Instant.now());
            sessionRepo.save(s);
            refreshTokenRepo.revokeBySession(s.getId());
        });
    }

    public UserProfileResponse getProfile(AuthPrincipal principal) {
        Organization org = orgRepo.findById(principal.organizationId())
                .orElseThrow(() -> ApiException.notFound("Organization not found"));
        return new UserProfileResponse(
                principal.userId(), principal.email(), principal.fullName(),
                org.getId(), org.getName(), principal.roles(), principal.permissions()
        );
    }

    private AuthTokensResponse issueSessionAndTokens(User user, Organization org, String ip, String userAgent) {
        Session session = new Session();
        session.setUserId(user.getId());
        session.setOrganizationId(org.getId());
        session.setIpAddress(ip);
        session.setUserAgent(userAgent);
        session.setExpiresAt(Instant.now().plusSeconds(jwtService.getRefreshTtlSeconds()));
        session = sessionRepo.save(session);

        String rawRefresh = jwtService.generateOpaqueRefreshToken();
        RefreshToken rt = new RefreshToken();
        rt.setSessionId(session.getId());
        rt.setUserId(user.getId());
        rt.setFamilyId(UUID.randomUUID());
        rt.setTokenHash(jwtService.hashToken(rawRefresh));
        rt.setExpiresAt(session.getExpiresAt());
        refreshTokenRepo.save(rt);

        AuthPrincipal principal = buildPrincipal(user, org.getId(), session.getId());
        String accessToken = jwtService.generateAccessToken(principal);
        return new AuthTokensResponse(accessToken, rawRefresh, "Bearer", jwtService.getAccessTtlSeconds(),
                new UserProfileResponse(user.getId(), user.getEmail(), user.getFullName(),
                        org.getId(), org.getName(), principal.roles(), principal.permissions()));
    }

    private AuthPrincipal buildPrincipal(User user, UUID orgId, UUID sessionId) {
        Set<String> roles = userRepo.findRoleCodes(orgId, user.getId());
        Set<String> perms = userRepo.findPermissionCodes(orgId, user.getId());
        return new AuthPrincipal(user.getId(), user.getEmail(), user.getFullName(), orgId, sessionId, roles, perms);
    }

    private void assignRole(UUID orgId, UUID userId, String roleCode) {
        em.createNativeQuery("""
                INSERT INTO user_roles (organization_id, user_id, role_id)
                SELECT :orgId, :userId, r.id FROM roles r WHERE r.code = :code
                ON CONFLICT DO NOTHING
                """)
                .setParameter("orgId", orgId)
                .setParameter("userId", userId)
                .setParameter("code", roleCode)
                .executeUpdate();
    }

    private void createDefaultEnvironment(UUID orgId) {
        em.createNativeQuery("SELECT set_config('app.current_tenant_id', :tid, true)")
                .setParameter("tid", orgId.toString()).getSingleResult();
        em.createNativeQuery("""
                INSERT INTO environments (organization_id, name, slug, tier, is_protected)
                VALUES (:orgId, 'Production', 'production', 'PRODUCTION', true),
                       (:orgId, 'Staging', 'staging', 'STAGING', false)
                ON CONFLICT DO NOTHING
                """)
                .setParameter("orgId", orgId)
                .executeUpdate();
    }

    private String slugify(String input) {
        return input.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
    }

    private String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) return "***";
        return email.charAt(0) + "***" + email.substring(at);
    }
}
