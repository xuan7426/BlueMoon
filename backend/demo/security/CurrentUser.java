
package com.example.demo.security;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class CurrentUser {

    private CurrentUser() {
        // Utility class - không cho phép khởi tạo object.
    }

    // Lấy AdminPrincipal hiện tại.
    public static CustomUserDetailsService.AdminPrincipal get() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal()
                instanceof CustomUserDetailsService.AdminPrincipal admin)) {

            throw new AccessDeniedException(
                    "Không tìm thấy Admin đang đăng nhập"
            );
        }

        return admin;
    }

    public static Long getAdminId() {
        return get().getId();
    }

    public static String getUsername() {
        return get().getUsername();
    }

    public static String getFullName() {
        return get().getFullName();
    }

    public static String getRole() {
        return get().getRole();
    }
}
