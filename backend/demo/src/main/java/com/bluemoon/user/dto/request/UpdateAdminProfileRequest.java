package com.bluemoon.user.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Cập nhật thông tin cá nhân. Không đổi được username, vai trò, trạng thái.
public record UpdateAdminProfileRequest(
        @NotBlank(message = "Họ tên không được để trống")
        @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
        String fullName,

        @Email(message = "Email không hợp lệ")
        @Size(max = 100, message = "Email tối đa 100 ký tự")
        String email,

        @Pattern(regexp = "^\\+?[0-9]{8,14}$", message = "Số điện thoại không hợp lệ")
        String phone) {
}
