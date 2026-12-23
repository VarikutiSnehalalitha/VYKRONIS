package com.vykronis.audit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {
    Page<AuditLog> findByOrganizationIdOrderByOccurredAtDesc(UUID organizationId, Pageable pageable);
    Page<AuditLog> findByOrganizationIdAndActionContainingIgnoreCaseOrderByOccurredAtDesc(
            UUID organizationId, String action, Pageable pageable);
}
