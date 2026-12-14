package com.bluemoon.security;

import com.bluemoon.auth.entity.AdminRole;
import com.bluemoon.auth.entity.AdminStatus;
import com.bluemoon.auth.entity.AdminUser;
import java.util.Collection;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

// Principal đặt trong SecurityContext: mang sẵn adminId/role để module khác không phải truy vấn lại.
public class AdminPrincipal implements UserDetails {

    private static final long serialVersionUID = 1L;

    private final Long adminId;
    private final String username;
    private final String passwordHash;
    private final AdminRole role;
    private final AdminStatus status;

    public AdminPrincipal(AdminUser user) {
        this.adminId = user.getId();
        this.username = user.getUsername();
        this.passwordHash = user.getPasswordHash();
        this.role = user.getRole();
        this.status = user.getStatus();
    }

    public Long getAdminId() { return adminId; }
    public AdminRole getRole() { return role; }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getPassword() { return passwordHash; }

    @Override
    public String getUsername() { return username; }

    @Override
    public boolean isAccountNonLocked() { return status == AdminStatus.ACTIVE; }

    @Override
    public boolean isEnabled() { return status == AdminStatus.ACTIVE; }
}
