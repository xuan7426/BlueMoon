
package com.bluemoon.auth.repository;

import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.auth.entity.AdminRole;
import com.bluemoon.auth.entity.AdminStatus;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface AdminUserRepository extends JpaRepository<AdminUser, Long>, JpaSpecificationExecutor<AdminUser> {

    Optional<AdminUser> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    boolean existsByCitizenId(String citizenId);

    Optional<AdminUser> findFirstByRole(AdminRole role);

    java.util.List<AdminUser> findAllByRoleAndStatusOrderByFullNameAsc(AdminRole role, AdminStatus status);
}
