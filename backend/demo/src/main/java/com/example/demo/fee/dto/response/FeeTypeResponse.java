package com.example.demo.fee.dto.response;

import java.time.LocalDate;

public record FeeTypeResponse(
        Long id,
        String code,
        String name,
        String category,
        String unit,
        String calculationMethod,
        String collectionCycle,
        Boolean mandatory,
        LocalDate effectiveFrom,
        String status
) {}
