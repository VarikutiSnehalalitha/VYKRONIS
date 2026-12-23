package com.vykronis.registry;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ApplicationRepository extends JpaRepository<Application, UUID> {
    List<Application> findByOrganizationIdOrderByNameAsc(UUID organizationId);
    Optional<Application> findByIdAndOrganizationId(UUID id, UUID organizationId);
}
