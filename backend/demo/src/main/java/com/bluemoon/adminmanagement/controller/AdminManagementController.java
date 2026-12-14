package com.bluemoon.adminmanagement.controller;

import com.bluemoon.adminmanagement.dto.request.ResetAdminPasswordRequest;
import com.bluemoon.adminmanagement.dto.request.UpdateAdminRequest;
import com.bluemoon.adminmanagement.service.AdminManagementService;
import com.bluemoon.auth.dto.response.AdminProfileResponse;
import com.bluemoon.auth.entity.AdminStatus;
import com.bluemoon.common.ApiResponse;
import com.bluemoon.common.PageResponse;
import com.bluemoon.common.Paging;

import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin-management/admins")
@PreAuthorize("hasRole('ADMIN_ROOT')")
public class AdminManagementController {

    private final AdminManagementService service;

    public AdminManagementController(
            AdminManagementService service) {
        this.service = service;
    }

    // Danh sách ADMIN
    @GetMapping
    public ApiResponse<PageResponse<AdminProfileResponse>> getAdmins(
            @RequestParam(defaultValue = "") String keyword,
            @RequestParam(required = false) AdminStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Page<AdminProfileResponse> result =
                service.getAdmins(
                        keyword,
                        status,
                        Paging.of(
                                page,
                                size,
                                Sort.by(
                                        Sort.Direction.DESC,
                                        "createdAt")
                        )
                );

        return ApiResponse.ok(PageResponse.from(result));
    }

    // Chi tiết ADMIN
    @GetMapping("/{adminId}")
    public ApiResponse<AdminProfileResponse> getAdmin(
            @PathVariable Long adminId) {

        return ApiResponse.ok(service.getAdmin(adminId));
    }

    // Cập nhật thông tin
    @PatchMapping("/{adminId}")
    public ApiResponse<AdminProfileResponse> updateAdmin(
            @PathVariable Long adminId,
            @Valid @RequestBody UpdateAdminRequest request) {

        return ApiResponse.ok(
                "Đã cập nhật tài khoản Admin",
                service.updateAdmin(adminId, request));
    }

    // Khóa tài khoản
    @PatchMapping("/{adminId}/lock")
    public ApiResponse<AdminProfileResponse> lockAdmin(
            @PathVariable Long adminId) {

        return ApiResponse.ok(
                "Đã khóa tài khoản Admin",
                service.lockAdmin(adminId));
    }

    // Mở khóa
    @PatchMapping("/{adminId}/unlock")
    public ApiResponse<AdminProfileResponse> unlockAdmin(
            @PathVariable Long adminId) {

        return ApiResponse.ok(
                "Đã mở khóa tài khoản Admin",
                service.unlockAdmin(adminId));
    }

    // Đặt lại mật khẩu
    @PatchMapping("/{adminId}/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @PathVariable Long adminId,
            @Valid @RequestBody ResetAdminPasswordRequest request) {

        service.resetPassword(adminId, request);

        return ResponseEntity.ok(
                ApiResponse.ok(
                        "Đã đặt lại mật khẩu Admin",
                        null));
    }
}