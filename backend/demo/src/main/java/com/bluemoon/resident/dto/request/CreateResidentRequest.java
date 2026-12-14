package com.bluemoon.resident.dto.request;

import com.bluemoon.resident.entity.Gender;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

// Tạo cư dân; có thể gắn luôn vào căn hộ qua trường apartment (tùy chọn).
public record CreateResidentRequest(
        @NotBlank(message = "Họ tên không được để trống")
        @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
        String fullName,

        @PastOrPresent(message = "Ngày sinh không được ở tương lai")
        LocalDate dateOfBirth,

        Gender gender,

        @Pattern(regexp = "^(\\d{9}|\\d{12})?$", message = "CCCD gồm 12 chữ số (hoặc CMND 9 chữ số)")
        String nationalId,

        @Pattern(regexp = "^(\\+?[0-9]{8,14})?$", message = "Số điện thoại không hợp lệ")
        String phone,

        @Email(message = "Email không hợp lệ")
        @Size(max = 100, message = "Email tối đa 100 ký tự")
        String email,

        @Size(max = 255, message = "Địa chỉ liên hệ tối đa 255 ký tự")
        String contactAddress,

        @Valid
        AssignResidentToApartmentRequest apartment) {
}
