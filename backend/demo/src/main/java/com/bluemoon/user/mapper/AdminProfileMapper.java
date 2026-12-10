
package com.bluemoon.auth.mapper;

import com.bluemoon.auth.dto.response.AdminProfileResponse;
import com.bluemoon.auth.entity.AdminUser;
import org.springframework.stereotype.Component;

@Component
public class AdminUserMapper {

    /*
    Chuyển thông tin AdminUser thành AdminProfileResponse.
    Không trả về passwordHash để đảm bảo an toàn.
    */
    public AdminProfileResponse toProfile(AdminUser user) {
        return new AdminProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.getStatus(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
