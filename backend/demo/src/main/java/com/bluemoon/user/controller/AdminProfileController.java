package com.bluemoon.user.controller;

import com.bluemoon.auth.dto.response.AdminProfileResponse;
import com.bluemoon.common.ApiResponse;
import com.bluemoon.dto.common.MessageResponse;
import com.bluemoon.user.dto.request.ChangePasswordRequest;
import com.bluemoon.user.dto.request.UpdateAdminProfileRequest;
import com.bluemoon.user.service.AdminProfileService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// UC03–UC04. Đường dẫn theo nhóm API trong README: /api/admin/profile và /api/auth/change-password.
@RestController
@RequestMapping("/api")
public class AdminProfileController {

    private final AdminProfileService adminProfileService;

    public AdminProfileController(AdminProfileService adminProfileService) {
        this.adminProfileService = adminProfileService;
    }

    @GetMapping("/admin/profile")
    public ApiResponse<AdminProfileResponse> getProfile() {
        return ApiResponse.ok(adminProfileService.getProfile());
    }

    @PutMapping("/admin/profile")
    public ApiResponse<AdminProfileResponse> updateProfile(@Valid @RequestBody UpdateAdminProfileRequest request) {
        return ApiResponse.ok("Đã cập nhật thông tin cá nhân", adminProfileService.updateProfile(request));
    }

    @PutMapping("/auth/change-password")
    public ApiResponse<MessageResponse> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        adminProfileService.changePassword(request);
        return ApiResponse.ok(new MessageResponse("Đã đổi mật khẩu"));
    }
}
