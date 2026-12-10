package com.bluemoon.resident.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

// Gắn cư dân vào căn hộ (tách khỏi sửa thông tin cá nhân để giữ lịch sử cư trú).
public record AssignResidentToApartmentRequest(
        @NotNull(message = "Căn hộ không được để trống")
        Long apartmentId,

        @Size(max = 50, message = "Quan hệ với chủ hộ tối đa 50 ký tự")
        String relationToHead,

        /** Mặc định false. Mỗi căn hộ chỉ có tối đa một chủ hộ hiện tại. */
        Boolean headOfHousehold,

        /** Mặc định hôm nay nếu để trống. */
        @PastOrPresent(message = "Ngày bắt đầu cư trú không được ở tương lai")
        LocalDate startDate) {
}
