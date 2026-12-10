package com.bluemoon.residentrecord.dto.request;

import com.bluemoon.residentrecord.entity.ResidentChangeType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/*
Ghi nhận một biến động nhân khẩu (UC14). Với TANG_NHAN_KHAU/CHUYEN_DEN hệ thống tạo liên kết cư trú;
với GIAM_NHAN_KHAU/CHUYEN_DI hệ thống kết thúc liên kết; THAY_DOI_THONG_TIN chỉ ghi lịch sử.
 */
public record CreateResidentChangeRequest(
        /** Bắt buộc, trừ THAY_DOI_THONG_TIN (có thể chỉ liên quan tới căn hộ). */
        Long residentId,

        @NotNull(message = "Căn hộ không được để trống")
        Long apartmentId,

        @NotNull(message = "Loại biến động không được để trống")
        ResidentChangeType type,

        @NotNull(message = "Ngày phát sinh không được để trống")
        @PastOrPresent(message = "Ngày phát sinh không được ở tương lai")
        LocalDate occurredOn,

        /** Chỉ dùng khi tạo liên kết (TANG_NHAN_KHAU, CHUYEN_DEN). */
        @Size(max = 50, message = "Quan hệ với chủ hộ tối đa 50 ký tự")
        String relationToHead,

        /** Chỉ dùng khi tạo liên kết. Mặc định false. */
        Boolean headOfHousehold,

        @Size(max = 255, message = "Thông tin liên quan tối đa 255 ký tự")
        String relatedInfo,

        @Size(max = 2000, message = "Lý do tối đa 2000 ký tự")
        String reason) {
}
