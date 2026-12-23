package com.vykronis.registry;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ServiceRepository extends JpaRepository<ServiceEntity, UUID> {
    List<ServiceEntity> findByOrganizationIdOrderByNameAsc(UUID organizationId);
    List<ServiceEntity> findByOrganizationIdAndApplicationId(UUID organizationId, UUID applicationId);
    Optional<ServiceEntity> findByIdAndOrganizationId(UUID id, UUID organizationId);
    long countByOrganizationIdAndHealthStatus(UUID organizationId, String healthStatus);
}
