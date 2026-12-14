package com.bluemoon.security;

import com.bluemoon.auth.entity.AdminRole;
import com.bluemoon.common.BusinessException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

// Lấy Admin đang đăng nhập; các module nghiệp vụ dùng để ghi nhận người thao tác.
@Component
public class CurrentUser {

    public AdminPrincipal principal() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof AdminPrincipal principal)) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Chưa đăng nhập");
        }
        return principal;
    }

    public Long adminId() {
        return principal().getAdminId();
    }

    public String username() {
        return principal().getUsername();
    }

    public AdminRole role() {
        return principal().getRole();
    }
}
