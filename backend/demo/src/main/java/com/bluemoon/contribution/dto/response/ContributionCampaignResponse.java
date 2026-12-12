package com.bluemoon.contribution.dto.response;
import java.math.BigDecimal;
import java.time.LocalDate;
public record ContributionCampaignResponse(Long id, String code, String name,
        BigDecimal targetAmount, LocalDate startDate, LocalDate endDate,
        String description, String status, BigDecimal receivedAmount, long contributionCount) {}
