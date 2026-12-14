
package com.bluemoon.adminmanagement.service;

import com.bluemoon.auth.entity.AdminRole;
import com.bluemoon.auth.entity.AdminStatus;
import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.auth.repository.AdminUserRepository;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.bluemoon.auth.mapper.AdminUserMapper;

@ExtendWith(MockitoExtension.class)
class AdminManagementServiceTest {

    @Mock
    private AdminUserRepository repository;

    @Mock
    private AdminUserMapper mapper;

    @InjectMocks
    private AdminManagementService service;

    /**
     * Tạo một tài khoản ADMIN phục vụ kiểm thử.
     */
    private AdminUser adminWithRole(AdminRole role) {
        AdminUser admin = new AdminUser();
        admin.setRole(role);
        admin.setStatus(AdminStatus.ACTIVE);
        admin.setUsername("admin_test");
        admin.setFullName("Test Admin");
        admin.setEmail("admin_test@example.com");
        return admin;
    }

    /**
     * Kiểm tra ADMIN_ROOT có thể khóa tài khoản ADMIN.
     */
    @Test
    void lockAdmin_changesStatusToLocked() {
        AdminUser admin = adminWithRole(AdminRole.ADMIN);

        when(repository.findById(10L))
                .thenReturn(Optional.of(admin));

        when(repository.save(admin))
                .thenReturn(admin);

        service.lockAdmin(10L);

        assertEquals(
                AdminStatus.LOCKED,
                admin.getStatus()
        );

        verify(repository).findById(10L);
        verify(repository).save(admin);
    }
}
