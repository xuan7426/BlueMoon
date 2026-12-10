package com.bluemoon.collection.dto.response;

import java.time.LocalDate;

import com.bluemoon.collection.entity.FeePeriodType;

public record FeePeriodResponse(
        Long id,
        String code,
        String name,
        LocalDate startDate,
        LocalDate endDate,
        FeePeriodType periodType,
        String status
) {}
