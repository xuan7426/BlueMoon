package com.bluemoon.auth.mapper;

import com.bluemoon.auth.dto.response.AdminProfileResponse;
import com.bluemoon.auth.entity.AdminUser;
import org.springframework.stereotype.Component;

@Component
public class AdminUserMapper {

    public AdminProfileResponse toProfile(AdminUser u) {
        return new AdminProfileResponse(
                u.getId(),
                u.getUsername(),
                u.getFullName(),
                u.getEmail(),
                u.getPhone(),
                u.getRole(),
                u.getStatus(),
                u.getCreatedAt(),
                u.getUpdatedAt());
    }
}
