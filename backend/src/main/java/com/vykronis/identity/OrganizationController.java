package com.vykronis.identity;

import com.vykronis.audit.AuditService;
import com.vykronis.common.ApiException;
import com.vykronis.common.ApiResponse;
import com.vykronis.identity.AuthDtos.*;
import com.vykronis.security.AuthPrincipal;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/v1/organizations")
public class OrganizationController {
    private final OrganizationRepository orgRepo;
    private final OrganizationMembershipRepository membershipRepo;
    private final UserRepository userRepo;
    private final AuditService auditService;

    @PersistenceContext
    private EntityManager em;

    public OrganizationController(
            OrganizationRepository orgRepo,
            OrganizationMembershipRepository membershipRepo,
            UserRepository userRepo,
            AuditService auditService
    ) {
        this.orgRepo = orgRepo;
        this.membershipRepo = membershipRepo;
        this.userRepo = userRepo;
        this.auditService = auditService;
    }

    @GetMapping
    public ApiResponse<List<Organization>> listMine(@AuthenticationPrincipal AuthPrincipal principal) {
        List<OrganizationMembership> memberships = membershipRepo.findByUserIdAndStatus(principal.userId(), "ACTIVE");
        List<UUID> orgIds = memberships.stream().map(OrganizationMembership::getOrganizationId).toList();
        return ApiResponse.ok(orgRepo.findAllById(orgIds));
    }

    @PostMapping
    @Transactional
    public ApiResponse<Organization> create(@Valid @RequestBody CreateOrganizationRequest req,
                                            @AuthenticationPrincipal AuthPrincipal principal) {
        String slug = req.name().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        if (orgRepo.existsBySlug(slug)) slug = slug + "-" + UUID.randomUUID().toString().substring(0, 6);
        Organization org = new Organization();
        org.setName(req.name().trim());
        org.setSlug(slug);
        if (req.planTier() != null) org.setPlanTier(req.planTier());
        if (req.demoModeEnabled() != null) org.setDemoModeEnabled(req.demoModeEnabled());
        org = orgRepo.save(org);

        OrganizationMembership m = new OrganizationMembership();
        m.setOrganizationId(org.getId());
        m.setUserId(principal.userId());
        m.setStatus("ACTIVE");
        membershipRepo.save(m);

        em.createNativeQuery("""
                INSERT INTO user_roles (organization_id, user_id, role_id)
                SELECT :orgId, :userId, r.id FROM roles r WHERE r.code = 'ORGANIZATION_ADMIN'
                ON CONFLICT DO NOTHING
                """)
                .setParameter("orgId", org.getId())
                .setParameter("userId", principal.userId())
                .executeUpdate();
        return ApiResponse.ok(org);
    }

    @GetMapping("/{id}")
    public ApiResponse<Organization> get(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal principal) {
        assertMember(principal, id);
        return ApiResponse.ok(orgRepo.findById(id).orElseThrow(() -> ApiException.notFound("Organization not found")));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_USERS') or hasRole('SUPER_ADMIN')")
    @Transactional
    public ApiResponse<Organization> update(@PathVariable UUID id,
                                            @Valid @RequestBody UpdateOrganizationRequest req,
                                            @AuthenticationPrincipal AuthPrincipal principal) {
        assertSameTenantOrSuper(principal, id);
        Organization org = orgRepo.findById(id).orElseThrow(() -> ApiException.notFound("Organization not found"));
        if (req.name() != null) org.setName(req.name().trim());
        if (req.demoModeEnabled() != null) org.setDemoModeEnabled(req.demoModeEnabled());
        if (req.maxServices() != null) org.setMaxServices(req.maxServices());
        if (req.maxUsers() != null) org.setMaxUsers(req.maxUsers());
        if (req.monthlyAiBudget() != null) org.setMonthlyAiBudget(req.monthlyAiBudget());
        org.setUpdatedAt(Instant.now());
        org = orgRepo.save(org);
        auditService.record(org.getId(), "ORGANIZATION_UPDATED", "ORGANIZATION", id.toString(), "SUCCESS", Map.of());
        return ApiResponse.ok(org);
    }

    @PostMapping("/{id}/kill-switch")
    @PreAuthorize("hasAuthority('MANAGE_KILL_SWITCH') or hasRole('SUPER_ADMIN')")
    @Transactional
    public ApiResponse<Organization> toggleKillSwitch(@PathVariable UUID id,
                                                      @RequestBody KillSwitchRequest req,
                                                      @AuthenticationPrincipal AuthPrincipal principal) {
        assertSameTenantOrSuper(principal, id);
        Organization org = orgRepo.findById(id).orElseThrow(() -> ApiException.notFound("Organization not found"));
        org.setKillSwitchActive(req.active());
        org.setKillSwitchReason(req.reason());
        org.setKillSwitchAt(Instant.now());
        org.setUpdatedAt(Instant.now());
        org = orgRepo.save(org);
        auditService.record(org.getId(),
                req.active() ? "KILL_SWITCH_ACTIVATED" : "KILL_SWITCH_RELEASED",
                "ORGANIZATION", id.toString(), "SUCCESS",
                Map.of("reason", String.valueOf(req.reason())));
        return ApiResponse.ok(org);
    }

    @GetMapping("/{id}/members")
    public ApiResponse<List<Map<String, Object>>> members(@PathVariable UUID id,
                                                          @AuthenticationPrincipal AuthPrincipal principal) {
        assertMember(principal, id);
        List<OrganizationMembership> list = membershipRepo.findByOrganizationId(id);
        List<Map<String, Object>> result = list.stream().map(m -> {
            User u = userRepo.findById(m.getUserId()).orElse(null);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("userId", m.getUserId());
            row.put("email", u != null ? u.getEmail() : "unknown");
            row.put("fullName", u != null ? u.getFullName() : "Unknown");
            row.put("status", m.getStatus());
            row.put("roles", userRepo.findRoleCodes(id, m.getUserId()));
            row.put("joinedAt", m.getJoinedAt());
            return row;
        }).toList();
        return ApiResponse.ok(result);
    }

    private void assertMember(AuthPrincipal principal, UUID orgId) {
        if (principal.roles().contains("SUPER_ADMIN")) return;
        membershipRepo.findByOrganizationIdAndUserId(orgId, principal.userId())
                .orElseThrow(() -> ApiException.forbidden("Not a member of this organization"));
    }

    private void assertSameTenantOrSuper(AuthPrincipal principal, UUID orgId) {
        if (principal.roles().contains("SUPER_ADMIN")) return;
        if (!principal.organizationId().equals(orgId)) {
            throw ApiException.forbidden("Cross-tenant modification denied");
        }
    }
}
