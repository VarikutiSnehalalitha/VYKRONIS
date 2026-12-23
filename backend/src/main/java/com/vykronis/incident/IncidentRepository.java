package com.vykronis.incident;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.Optional;
import java.util.UUID;

public interface IncidentRepository extends JpaRepository<Incident, UUID>, JpaSpecificationExecutor<Incident> {
    Optional<Incident> findByIdAndOrganizationId(UUID id, UUID organizationId);
    long countByOrganizationId(UUID organizationId);
    long countByOrganizationIdAndStatusIn(UUID organizationId, java.util.Collection<String> statuses);
    Page<Incident> findByOrganizationIdOrderByDetectedAtDesc(UUID organizationId, Pageable pageable);
}
