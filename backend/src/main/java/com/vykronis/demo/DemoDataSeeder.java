package com.vykronis.demo;

import com.vykronis.common.TenantTransactionService;
import com.vykronis.identity.Organization;
import com.vykronis.identity.OrganizationMembership;
import com.vykronis.identity.OrganizationMembershipRepository;
import com.vykronis.identity.OrganizationRepository;
import com.vykronis.identity.User;
import com.vykronis.identity.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

/**
 * Seeds the VYKRONIS demonstration environment strictly when vykronis.demo-mode=true.
 * All seeded telemetry/incidents are explicitly flagged is_synthetic = true so they never mix
 * with real production telemetry.
 */
@Component
@ConditionalOnProperty(name = "vykronis.demo-mode", havingValue = "true")
public class DemoDataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final OrganizationRepository orgRepo;
    private final UserRepository userRepo;
    private final OrganizationMembershipRepository membershipRepo;
    private final PasswordEncoder passwordEncoder;
    private final TenantTransactionService tenantTx;

    @PersistenceContext
    private EntityManager em;

    public DemoDataSeeder(
            OrganizationRepository orgRepo,
            UserRepository userRepo,
            OrganizationMembershipRepository membershipRepo,
            PasswordEncoder passwordEncoder,
            TenantTransactionService tenantTx
    ) {
        this.orgRepo = orgRepo;
        this.userRepo = userRepo;
        this.membershipRepo = membershipRepo;
        this.passwordEncoder = passwordEncoder;
        this.tenantTx = tenantTx;
    }

    @Override
    public void run(String... args) {
        if (orgRepo.existsBySlug("meridian-fintech")) {
            log.info("VYKRONIS demo environment already seeded.");
            return;
        }
        log.info("Seeding VYKRONIS enterprise DEMO environment (synthetic data flagged)...");

        Organization meridian = seedOrg("Meridian FinTech Corp", "meridian-fintech", "ENTERPRISE");
        seedOrg("Aegis Cloud Logistics", "aegis-logistics", "ENTERPRISE");
        seedOrg("NovaHealth Systems", "novahealth-systems", "PRO");

        // Demo login accounts (passwords ONLY for local demo mode, documented in README)
        User admin = seedUser("admin@vykronis.demo", "VykronisDemo!2026", "Elena Vance", meridian.getId(), "ORGANIZATION_ADMIN");
        seedUser("sre@vykronis.demo", "VykronisDemo!2026", "Marcus Chen", meridian.getId(), "SRE_ENGINEER");
        seedUser("devops@vykronis.demo", "VykronisDemo!2026", "Priya Nair", meridian.getId(), "DEVOPS_ENGINEER");
        seedUser("auditor@vykronis.demo", "VykronisDemo!2026", "Jonas Lindqvist", meridian.getId(), "SECURITY_AUDITOR");
        seedUser("viewer@vykronis.demo", "VykronisDemo!2026", "Sofia Morales", meridian.getId(), "VIEWER");

        tenantTx.runInTenant(meridian.getId(), () -> {
            UUID prodId = UUID.randomUUID();
            UUID stagingId = UUID.randomUUID();
            em.createNativeQuery("""
                    INSERT INTO environments (id, organization_id, name, slug, tier, is_protected, region) VALUES
                    (:prod, :oid, 'Production', 'production', 'PRODUCTION', true, 'us-east-1'),
                    (:stg, :oid, 'Staging', 'staging', 'STAGING', false, 'us-east-1')
                    """).setParameter("prod", prodId).setParameter("stg", stagingId).setParameter("oid", meridian.getId()).executeUpdate();

            List<String[]> apps = List.of(
                    new String[]{"Payments Platform", "payments-platform", "CRITICAL"},
                    new String[]{"Identity & Access", "identity-access", "CRITICAL"},
                    new String[]{"Ledger Core", "ledger-core", "HIGH"},
                    new String[]{"Notification Hub", "notification-hub", "MEDIUM"},
                    new String[]{"Analytics Pipeline", "analytics-pipeline", "MEDIUM"}
            );

            UUID[] appIds = new UUID[apps.size()];
            for (int i = 0; i < apps.size(); i++) {
                appIds[i] = UUID.randomUUID();
                em.createNativeQuery("""
                        INSERT INTO applications (id, organization_id, name, slug, owner_team, criticality, status)
                        VALUES (:id, :oid, :name, :slug, 'Platform Reliability', :crit, 'HEALTHY')
                        """)
                        .setParameter("id", appIds[i]).setParameter("oid", meridian.getId())
                        .setParameter("name", apps.get(i)[0]).setParameter("slug", apps.get(i)[1])
                        .setParameter("crit", apps.get(i)[2]).executeUpdate();
            }

            String[] svcNames = {
                    "api-gateway", "checkout-service", "payment-processor",
                    "auth-service", "token-issuer", "rbac-engine",
                    "ledger-writer", "ledger-reader", "postgres-proxy",
                    "email-dispatcher", "slack-bridge", "webhook-relay",
                    "telemetry-ingest", "anomaly-scorer", "report-builder"
            };
            String[] svcHealth = {
                    "HEALTHY", "CRITICAL", "DEGRADED",
                    "HEALTHY", "HEALTHY", "HEALTHY",
                    "DEGRADED", "HEALTHY", "CRITICAL",
                    "HEALTHY", "HEALTHY", "HEALTHY",
                    "HEALTHY", "HEALTHY", "HEALTHY"
            };

            UUID[] svcIds = new UUID[svcNames.length];
            for (int i = 0; i < svcNames.length; i++) {
                svcIds[i] = UUID.randomUUID();
                UUID appId = appIds[i / 3];
                em.createNativeQuery("""
                        INSERT INTO services (id, organization_id, application_id, environment_id, name, slug, version, health_status,
                                              availability_pct, cpu_pct, memory_pct, request_rate_rps, error_rate_pct, latency_p95_ms, db_pool_used_pct)
                        VALUES (:id, :oid, :aid, :eid, :name, :slug, 'v2.14.0', :health,
                                :avail, :cpu, :mem, :rps, :err, :lat, :pool)
                        """)
                        .setParameter("id", svcIds[i]).setParameter("oid", meridian.getId())
                        .setParameter("aid", appId).setParameter("eid", prodId)
                        .setParameter("name", svcNames[i]).setParameter("slug", svcNames[i])
                        .setParameter("health", svcHealth[i])
                        .setParameter("avail", "CRITICAL".equals(svcHealth[i]) ? 97.420 : "DEGRADED".equals(svcHealth[i]) ? 99.180 : 99.970)
                        .setParameter("cpu", "CRITICAL".equals(svcHealth[i]) ? 89.4 : "DEGRADED".equals(svcHealth[i]) ? 71.2 : 34.5)
                        .setParameter("mem", "CRITICAL".equals(svcHealth[i]) ? 91.0 : "DEGRADED".equals(svcHealth[i]) ? 76.5 : 48.2)
                        .setParameter("rps", 420.0 + i * 37)
                        .setParameter("err", "CRITICAL".equals(svcHealth[i]) ? 4.850 : "DEGRADED".equals(svcHealth[i]) ? 1.420 : 0.080)
                        .setParameter("lat", "CRITICAL".equals(svcHealth[i]) ? 1840.0 : "DEGRADED".equals(svcHealth[i]) ? 620.0 : 88.0)
                        .setParameter("pool", "CRITICAL".equals(svcHealth[i]) ? 97.5 : 41.0)
                        .executeUpdate();
            }

            // Seed 32 realistic incidents covering all 10 required scenarios
            String[][] scenarios = {
                    {"API_LATENCY_SPIKE", "P1", "INVESTIGATING", "API gateway p95 latency spiked to 1,840ms"},
                    {"DB_CONNECTION_EXHAUSTION", "P1", "MITIGATING", "Primary Postgres connection pool saturated at 97.5%"},
                    {"MEMORY_LEAK", "P2", "OPEN", "Sustained heap growth on checkout-service pods"},
                    {"FAILED_DEPLOYMENT", "P1", "OPEN", "Deployment v2.14.3 failed canary health probes"},
                    {"HTTP_500_SPIKE", "P2", "ACKNOWLEDGED", "Elevated HTTP 502/500 responses on payment-processor"},
                    {"K8S_POD_RESTART_LOOP", "P2", "INVESTIGATING", "CrashLoopBackOff on ledger-writer workers"},
                    {"DISK_SPACE_EXHAUSTION", "P3", "OPEN", "Node EBS volume usage reached 91% threshold"},
                    {"EXTERNAL_API_TIMEOUT", "P2", "RESOLVED", "Stripe settlement gateway timeouts (>8s)"},
                    {"NETWORK_PACKET_LOSS", "P3", "RESOLVED", "Inter-AZ packet loss between us-east-1a and 1b"},
                    {"TRAFFIC_SPIKE", "P2", "RESOLVED", "Flash-sale surge exceeded autoscaler ceiling by 2.4x"}
            };
            for (int i = 0; i < 32; i++) {
                String[] sc = scenarios[i % scenarios.length];
                UUID incId = UUID.randomUUID();
                String status = i < 6 ? sc[2] : (i % 3 == 0 ? "OPEN" : "RESOLVED");
                em.createNativeQuery("""
                        INSERT INTO incidents (id, organization_id, environment_id, incident_key, title, severity, status, scenario_type,
                                               assignee_id, mttd_seconds, mttr_seconds, is_synthetic, detected_at, resolved_at)
                        VALUES (:id, :oid, :eid, :key, :title, :sev, :st, :sc,
                                :assignee, :mttd, :mttr, true,
                                NOW() - make_interval(hours => :hrs),
                                CASE WHEN :st = 'RESOLVED' THEN NOW() - make_interval(hours => GREATEST(0, :hrs - 1)) ELSE NULL END)
                        """)
                        .setParameter("id", incId).setParameter("oid", meridian.getId()).setParameter("eid", prodId)
                        .setParameter("key", String.format("INC-%04d", i + 1))
                        .setParameter("title", "[DEMO] " + sc[3] + (i >= 10 ? " #" + (i + 1) : ""))
                        .setParameter("sev", sc[1]).setParameter("st", status).setParameter("sc", sc[0])
                        .setParameter("assignee", admin.getId())
                        .setParameter("mttd", 25 + (i * 7) % 120)
                        .setParameter("mttr", "RESOLVED".equals(status) ? 620 + (i * 95) % 2400 : null)
                        .setParameter("hrs", i * 4 + 1)
                        .executeUpdate();
            }

            // Default remediation policies
            for (String action : new String[]{"RESTART_SERVICE", "SCALE_DEPLOYMENT", "ROLLBACK_DEPLOYMENT",
                    "CLEAR_CACHE", "DISABLE_FEATURE_FLAG", "RUN_DIAGNOSTICS", "REVERT_CONFIG"}) {
                String risk = "RUN_DIAGNOSTICS".equals(action) ? "LOW"
                        : ("CLEAR_CACHE".equals(action) || "DISABLE_FEATURE_FLAG".equals(action)) ? "MEDIUM"
                        : ("ROLLBACK_DEPLOYMENT".equals(action) || "REVERT_CONFIG".equals(action)) ? "CRITICAL" : "HIGH";
                em.createNativeQuery("""
                        INSERT INTO remediation_policies (organization_id, action_type, environment_tier, risk_level, requires_approval)
                        VALUES (:oid, :act, 'PRODUCTION', :risk, :req) ON CONFLICT DO NOTHING
                        """)
                        .setParameter("oid", meridian.getId()).setParameter("act", action)
                        .setParameter("risk", risk).setParameter("req", !"LOW".equals(risk))
                        .executeUpdate();
            }
        });
        log.info("VYKRONIS demo seed completed.");
    }

    private Organization seedOrg(String name, String slug, String tier) {
        Organization o = new Organization();
        o.setName(name);
        o.setSlug(slug);
        o.setPlanTier(tier);
        o.setDemoModeEnabled(true);
        return orgRepo.save(o);
    }

    private User seedUser(String email, String rawPass, String fullName, UUID orgId, String roleCode) {
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPass));
        u.setFullName(fullName);
        u.setStatus("ACTIVE");
        u = userRepo.save(u);

        OrganizationMembership m = new OrganizationMembership();
        m.setOrganizationId(orgId);
        m.setUserId(u.getId());
        m.setDefault(true);
        m.setStatus("ACTIVE");
        membershipRepo.save(m);

        em.createNativeQuery("""
                INSERT INTO user_roles (organization_id, user_id, role_id)
                SELECT :oid, :uid, r.id FROM roles r WHERE r.code = :code ON CONFLICT DO NOTHING
                """).setParameter("oid", orgId).setParameter("uid", u.getId()).setParameter("code", roleCode).executeUpdate();
        return u;
    }
}
