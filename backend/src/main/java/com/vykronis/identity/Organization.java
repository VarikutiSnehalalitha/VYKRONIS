package com.vykronis.identity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "organizations")
public class Organization {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(nullable = false, length = 160)
    private String name;
    @Column(nullable = false, unique = true, length = 100)
    private String slug;
    @Column(name = "plan_tier", nullable = false, length = 40)
    private String planTier = "ENTERPRISE";
    @Column(nullable = false, length = 32)
    private String status = "ACTIVE";
    @Column(name = "max_services", nullable = false)
    private int maxServices = 100;
    @Column(name = "max_users", nullable = false)
    private int maxUsers = 50;
    @Column(name = "monthly_ai_budget", nullable = false)
    private int monthlyAiBudget = 50000;
    @Column(name = "demo_mode_enabled", nullable = false)
    private boolean demoModeEnabled = false;
    @Column(name = "kill_switch_active", nullable = false)
    private boolean killSwitchActive = false;
    @Column(name = "kill_switch_reason")
    private String killSwitchReason;
    @Column(name = "kill_switch_at")
    private Instant killSwitchAt;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getPlanTier() { return planTier; }
    public void setPlanTier(String planTier) { this.planTier = planTier; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getMaxServices() { return maxServices; }
    public void setMaxServices(int maxServices) { this.maxServices = maxServices; }
    public int getMaxUsers() { return maxUsers; }
    public void setMaxUsers(int maxUsers) { this.maxUsers = maxUsers; }
    public int getMonthlyAiBudget() { return monthlyAiBudget; }
    public void setMonthlyAiBudget(int monthlyAiBudget) { this.monthlyAiBudget = monthlyAiBudget; }
    public boolean isDemoModeEnabled() { return demoModeEnabled; }
    public void setDemoModeEnabled(boolean demoModeEnabled) { this.demoModeEnabled = demoModeEnabled; }
    public boolean isKillSwitchActive() { return killSwitchActive; }
    public void setKillSwitchActive(boolean killSwitchActive) { this.killSwitchActive = killSwitchActive; }
    public String getKillSwitchReason() { return killSwitchReason; }
    public void setKillSwitchReason(String killSwitchReason) { this.killSwitchReason = killSwitchReason; }
    public Instant getKillSwitchAt() { return killSwitchAt; }
    public void setKillSwitchAt(Instant killSwitchAt) { this.killSwitchAt = killSwitchAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
