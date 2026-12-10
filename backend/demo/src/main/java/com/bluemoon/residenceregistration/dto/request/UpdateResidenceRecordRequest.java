package com.bluemoon.residenceregistration.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

// Chỉ sửa được hồ sơ còn hiệu lực (ACTIVE); không đổi cư dân hoặc loại đăng ký.
public record UpdateResidenceRecordRequest(
        @NotNull(message = "Ngày bắt đầu không được để trống")
        LocalDate startDate,

        LocalDate endDate,

        @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
        String address,

        @Size(max = 2000, message = "Lý do tối đa 2000 ký tự")
        String reason) {
}
