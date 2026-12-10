package com.bluemoon.residenceregistration.dto.request;

import com.bluemoon.residenceregistration.entity.ResidenceType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record CreateResidenceRecordRequest(
        @NotNull(message = "Cư dân không được để trống")
        Long residentId,

        @NotNull(message = "Loại đăng ký (TAM_TRU/TAM_VANG) không được để trống")
        ResidenceType type,

        @NotNull(message = "Ngày bắt đầu không được để trống")
        LocalDate startDate,

        /** Ngày kết thúc dự kiến; để trống nếu chưa xác định. Không được trước ngày bắt đầu. */
        LocalDate endDate,

        @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
        String address,

        @Size(max = 2000, message = "Lý do tối đa 2000 ký tự")
        String reason) {
}
