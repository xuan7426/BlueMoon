package com.bluemoon.apartment.dto.request;

import com.bluemoon.apartment.entity.ApartmentStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/**
 * Mã căn hộ không đổi được sau khi tạo (các khoản phải thu sẽ tham chiếu căn hộ).
 * Đổi diện tích chỉ ảnh hưởng kỳ thu lập sau đó; khoản phải thu cũ giữ snapshot riêng.
 */
public record UpdateApartmentRequest(
        @NotBlank(message = "Số căn hộ/số phòng không được để trống")
        @Size(max = 20, message = "Số căn hộ tối đa 20 ký tự")
        String unitNumber,

        @NotNull(message = "Tầng không được để trống")
        @Min(value = 0, message = "Tầng không được âm")
        Integer floor,

        @NotNull(message = "Diện tích không được để trống")
        @DecimalMin(value = "0.01", message = "Diện tích phải lớn hơn 0")
        @Digits(integer = 6, fraction = 2, message = "Diện tích tối đa 6 chữ số nguyên và 2 chữ số thập phân")
        BigDecimal area,

        @Size(max = 50, message = "Loại căn hộ tối đa 50 ký tự")
        String type,

        @NotNull(message = "Trạng thái không được để trống")
        ApartmentStatus status) {
}
