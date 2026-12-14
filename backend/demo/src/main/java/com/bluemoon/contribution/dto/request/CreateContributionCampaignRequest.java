package com.bluemoon.contribution.dto.request;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateContributionCampaignRequest(
        @NotBlank @Size(max = 150) String name,
        @DecimalMin("0.00") BigDecimal suggestedAmount,
        @NotNull LocalDate startDate,
        LocalDate endDate,
        String description) {}
