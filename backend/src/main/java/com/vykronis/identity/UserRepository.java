package com.vykronis.identity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.*;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    Optional<User> findByPasswordResetToken(String token);

    @Query(value = """
        SELECT r.code FROM user_roles ur
        JOIN roles r ON r.id = ur.role_id
        WHERE ur.organization_id = :orgId AND ur.user_id = :userId
        """, nativeQuery = true)
    Set<String> findRoleCodes(@Param("orgId") UUID orgId, @Param("userId") UUID userId);

    @Query(value = """
        SELECT DISTINCT p.code FROM user_roles ur
        JOIN role_permissions rp ON rp.role_id = ur.role_id
        JOIN permissions p ON p.id = rp.permission_id
        WHERE ur.organization_id = :orgId AND ur.user_id = :userId
        """, nativeQuery = true)
    Set<String> findPermissionCodes(@Param("orgId") UUID orgId, @Param("userId") UUID userId);
}
