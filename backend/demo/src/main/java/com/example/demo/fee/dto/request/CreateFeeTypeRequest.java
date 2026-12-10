package com.example.demo.fee.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateFeeTypeRequest(
        @NotBlank @Size(max = 30) String code,
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 30) String category,
        @Size(max = 30) String unit,
        @Size(max = 100) String calculationMethod,
        @NotBlank @Size(max = 20) String collectionCycle,
        @NotNull Boolean mandatory,
        @NotNull LocalDate effectiveFrom,
        @DecimalMin(value = "0.00", message = "Đơn giá ban đầu không được âm")
        BigDecimal initialPrice
) {
    // Giữ constructor cũ để các nơi đang khởi tạo request trong code/test không bị vỡ.
    public CreateFeeTypeRequest(
            String code,
            String name,
            String category,
            String unit,
            String calculationMethod,
            String collectionCycle,
            Boolean mandatory,
            LocalDate effectiveFrom
    ) {
        this(code, name, category, unit, calculationMethod,
                collectionCycle, mandatory, effectiveFrom, null);
    }
}
