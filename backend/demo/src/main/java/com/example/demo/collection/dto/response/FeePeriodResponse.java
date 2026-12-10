package com.example.demo.collection.dto.response;

import com.example.demo.collection.entity.FeePeriodType;

import java.time.LocalDate;

public record FeePeriodResponse(
        Long id,
        String code,
        String name,
        LocalDate startDate,
        LocalDate endDate,
        FeePeriodType periodType,
        String status
) {}
