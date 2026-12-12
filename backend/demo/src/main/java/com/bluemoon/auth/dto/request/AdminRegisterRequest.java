
package com.bluemoon.auth.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AdminRegisterRequest(

        @NotBlank(message = "Họ tên không được để trống")
        @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
        String fullName,

        @NotBlank(message = "Tên đăng nhập không được để trống")
        @Size(min = 3, max = 50,
                message = "Tên đăng nhập từ 3 đến 50 ký tự")
        @Pattern(
                regexp = "^[A-Za-z0-9_.-]+$",
                message = "Tên đăng nhập chỉ gồm chữ, số, dấu . _ -"
        )
        String username,

        @NotBlank(message = "Số CCCD không được để trống")
        @Pattern(
                regexp = "^[0-9]{12}$",
                message = "Số CCCD phải gồm đúng 12 chữ số"
        )
        String citizenId,

        @Email(message = "Email không hợp lệ")
        @Size(max = 100, message = "Email tối đa 100 ký tự")
        String email,

        @Pattern(
                regexp = "^\\s*$|^\\+?[0-9]{8,14}$",
                message = "Số điện thoại không hợp lệ"
        )
        String phone,

        @NotBlank(message = "Mật khẩu không được để trống")
        @Size(min = 8, max = 64,
                message = "Mật khẩu từ 8 đến 64 ký tự")
        @Pattern(
                regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$",
                message = "Mật khẩu phải có cả chữ và số"
        )
        String password,

        @NotBlank(message = "Vui lòng xác nhận mật khẩu")
        String confirmPassword
) {
}
