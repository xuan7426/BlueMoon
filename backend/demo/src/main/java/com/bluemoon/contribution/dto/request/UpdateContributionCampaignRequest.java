package com.bluemoon.contribution.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record UpdateContributionCampaignRequest(
        @NotBlank @Size(max = 150) String name,
        @DecimalMin("0.00") BigDecimal suggestedAmount,
        @NotBlank @Pattern(regexp = "OPEN|CLOSED",
                message = "Trạng thái chỉ được là OPEN hoặc CLOSED") String status) {
}
