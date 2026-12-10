package com.example.demo.fee.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateFeePriceRequest(
        @NotNull @DecimalMin(value = "0.00") BigDecimal amount,
        @NotNull LocalDate validFrom,
        LocalDate validTo
) {}
