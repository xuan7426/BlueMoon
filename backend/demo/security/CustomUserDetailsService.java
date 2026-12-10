
package com.example.demo.security;

import com.example.demo.auth.entity.AdminUser;
import com.example.demo.auth.repository.AdminUserRepository;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.List;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final AdminUserRepository adminUserRepository;

    public CustomUserDetailsService(
            AdminUserRepository adminUserRepository
    ) {
        this.adminUserRepository = adminUserRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username)
            throws UsernameNotFoundException {

        AdminUser adminUser = adminUserRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new UsernameNotFoundException(
                                "Không tìm thấy tài khoản Admin: " + username
                        )
                );

        return new AdminPrincipal(
                adminUser.getId(),
                adminUser.getUsername(),
                adminUser.getPasswordHash(),
                adminUser.getFullName(),
                String.valueOf(adminUser.getRole()),
                "ACTIVE".equalsIgnoreCase(
                        String.valueOf(adminUser.getStatus())
                )
        );
    }

    // Principal riêng cho tài khoản Admin.
    public static class AdminPrincipal implements UserDetails {

        private final Long id;
        private final String username;
        private final String password;
        private final String fullName;
        private final String role;
        private final boolean enabled;

        public AdminPrincipal(
                Long id,
                String username,
                String password,
                String fullName,
                String role,
                boolean enabled
        ) {
            this.id = id;
            this.username = username;
            this.password = password;
            this.fullName = fullName;
            this.role = role;
            this.enabled = enabled;
        }

        public Long getId() {
            return id;
        }

        public String getFullName() {
            return fullName;
        }

        public String getRole() {
            return role;
        }

        @Override
        public Collection<? extends GrantedAuthority> getAuthorities() {
            String authority = role.startsWith("ROLE_")
                    ? role
                    : "ROLE_" + role;

            return List.of(new SimpleGrantedAuthority(authority));
        }

        @Override
        public String getPassword() {
            return password;
        }

        @Override
        public String getUsername() {
            return username;
        }

        @Override
        public boolean isAccountNonExpired() {
            return true;
        }

        @Override
        public boolean isAccountNonLocked() {
            return true;
        }

        @Override
        public boolean isCredentialsNonExpired() {
            return true;
        }

        @Override
        public boolean isEnabled() {
            return enabled;
        }
    }
}
