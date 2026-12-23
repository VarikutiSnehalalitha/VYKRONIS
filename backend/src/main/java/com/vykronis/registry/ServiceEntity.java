package com.vykronis.registry;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "services")
public class ServiceEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(name = "organization_id", nullable = false)
    private UUID organizationId;
    @Column(name = "application_id", nullable = false)
    private UUID applicationId;
    @Column(name = "environment_id", nullable = false)
    private UUID environmentId;
    @Column(nullable = false, length = 140)
    private String name;
    @Column(nullable = false, length = 100)
    private String slug;
    @Column(name = "service_type", nullable = false, length = 40)
    private String serviceType = "MICROSERVICE";
    private String language;
    private String version;
    @Column(name = "health_status", nullable = false, length = 32)
    private String healthStatus = "HEALTHY";
    @Column(name = "availability_pct", nullable = false, precision = 6, scale = 3)
    private BigDecimal availabilityPct = new BigDecimal("99.950");
    @Column(name = "cpu_pct", nullable = false, precision = 5, scale = 2)
    private BigDecimal cpuPct = BigDecimal.ZERO;
    @Column(name = "memory_pct", nullable = false, precision = 5, scale = 2)
    private BigDecimal memoryPct = BigDecimal.ZERO;
    @Column(name = "request_rate_rps", nullable = false, precision = 10, scale = 2)
    private BigDecimal requestRateRps = BigDecimal.ZERO;
    @Column(name = "error_rate_pct", nullable = false, precision = 6, scale = 3)
    private BigDecimal errorRatePct = BigDecimal.ZERO;
    @Column(name = "latency_p95_ms", nullable = false, precision = 10, scale = 2)
    private BigDecimal latencyP95Ms = BigDecimal.ZERO;
    @Column(name = "db_pool_used_pct", nullable = false, precision = 5, scale = 2)
    private BigDecimal dbPoolUsedPct = BigDecimal.ZERO;
    @Column(name = "owner_email")
    private String ownerEmail;
    @Column(name = "last_deployed_at")
    private Instant lastDeployedAt;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public UUID getId() { return id; }
    public UUID getOrganizationId() { return organizationId; }
    public void setOrganizationId(UUID organizationId) { this.organizationId = organizationId; }
    public UUID getApplicationId() { return applicationId; }
    public void setApplicationId(UUID applicationId) { this.applicationId = applicationId; }
    public UUID getEnvironmentId() { return environmentId; }
    public void setEnvironmentId(UUID environmentId) { this.environmentId = environmentId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getServiceType() { return serviceType; }
    public void setServiceType(String serviceType) { this.serviceType = serviceType; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getVersion() { return version; }
    public void setVersion(String version) { this.version = version; }
    public String getHealthStatus() { return healthStatus; }
    public void setHealthStatus(String healthStatus) { this.healthStatus = healthStatus; }
    public BigDecimal getAvailabilityPct() { return availabilityPct; }
    public void setAvailabilityPct(BigDecimal availabilityPct) { this.availabilityPct = availabilityPct; }
    public BigDecimal getCpuPct() { return cpuPct; }
    public void setCpuPct(BigDecimal cpuPct) { this.cpuPct = cpuPct; }
    public BigDecimal getMemoryPct() { return memoryPct; }
    public void setMemoryPct(BigDecimal memoryPct) { this.memoryPct = memoryPct; }
    public BigDecimal getRequestRateRps() { return requestRateRps; }
    public void setRequestRateRps(BigDecimal requestRateRps) { this.requestRateRps = requestRateRps; }
    public BigDecimal getErrorRatePct() { return errorRatePct; }
    public void setErrorRatePct(BigDecimal errorRatePct) { this.errorRatePct = errorRatePct; }
    public BigDecimal getLatencyP95Ms() { return latencyP95Ms; }
    public void setLatencyP95Ms(BigDecimal latencyP95Ms) { this.latencyP95Ms = latencyP95Ms; }
    public BigDecimal getDbPoolUsedPct() { return dbPoolUsedPct; }
    public void setDbPoolUsedPct(BigDecimal dbPoolUsedPct) { this.dbPoolUsedPct = dbPoolUsedPct; }
    public String getOwnerEmail() { return ownerEmail; }
    public void setOwnerEmail(String ownerEmail) { this.ownerEmail = ownerEmail; }
    public Instant getLastDeployedAt() { return lastDeployedAt; }
    public void setLastDeployedAt(Instant lastDeployedAt) { this.lastDeployedAt = lastDeployedAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
