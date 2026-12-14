package com.bluemoon.collection.dto.request;

import com.bluemoon.collection.entity.FeePeriodType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateFeePeriodRequest(
        @NotBlank @Size(max = 30) String code,
        @NotBlank @Size(max = 100) String name,
        @NotNull LocalDate startDate,
        @NotNull LocalDate endDate,
        LocalDate dueDate,
        @NotNull FeePeriodType periodType,
        @DecimalMin("0.00") BigDecimal suggestedAmount
) {
    public CreateFeePeriodRequest(String code, String name, LocalDate startDate, LocalDate endDate, FeePeriodType periodType) {
        this(code, name, startDate, endDate, null, periodType, null);
    }
}
