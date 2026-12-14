package com.bluemoon.statistics.dto.response;
import java.math.BigDecimal;
public record FeeStatisticsResponse(Long feeTypeId,String feeTypeCode,String feeTypeName,boolean mandatory,BigDecimal totalDue,BigDecimal totalCollected,BigDecimal totalOutstanding,int apartmentCount) {}
