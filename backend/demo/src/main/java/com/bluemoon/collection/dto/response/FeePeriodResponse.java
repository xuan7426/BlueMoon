package com.bluemoon.collection.dto.response;
import com.bluemoon.collection.entity.FeePeriodType;
import java.math.BigDecimal;
import java.time.LocalDate;
public record FeePeriodResponse(Long id,String code,String name,LocalDate startDate,LocalDate endDate,LocalDate dueDate,FeePeriodType periodType,String status,BigDecimal suggestedAmount) {}
