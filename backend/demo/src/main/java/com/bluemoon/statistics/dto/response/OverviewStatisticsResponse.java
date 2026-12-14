package com.bluemoon.statistics.dto.response;
import java.math.BigDecimal;
public record OverviewStatisticsResponse(BigDecimal totalDue,BigDecimal totalCollected,BigDecimal totalOutstanding,BigDecimal collectionRate,int receivableCount,int paidCount,int partiallyPaidCount,int unpaidCount) {}
