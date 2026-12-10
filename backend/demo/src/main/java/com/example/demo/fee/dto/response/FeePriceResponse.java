package com.example.demo.fee.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record FeePriceResponse(
        Long id,
        Long feeTypeId,
        BigDecimal amount,
        LocalDate validFrom,
        LocalDate validTo
) {}
