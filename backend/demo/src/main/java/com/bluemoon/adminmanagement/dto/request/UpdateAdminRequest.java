package com.bluemoon.adminmanagement.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateAdminRequest(

        @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
        String fullName,

        @Email(message = "Email không hợp lệ")
        @Size(max = 100, message = "Email tối đa 100 ký tự")
        String email,

        @Pattern(
            regexp = "^\\s*$|^\\+?[0-9]{8,14}$",
            message = "Số điện thoại không hợp lệ"
        )
        String phone
) {
}