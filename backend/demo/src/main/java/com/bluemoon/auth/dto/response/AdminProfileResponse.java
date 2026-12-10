package com.bluemoon.auth.dto.response;

import com.bluemoon.auth.entity.AdminRole;
import com.bluemoon.auth.entity.AdminStatus;
import java.time.OffsetDateTime;

/** Thông tin tài khoản Admin. Không bao giờ chứa password hash. */
public record AdminProfileResponse(
        Long adminId,
        String username,
        String fullName,
        String email,
        String phone,
        AdminRole role,
        AdminStatus status,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt) {
}
