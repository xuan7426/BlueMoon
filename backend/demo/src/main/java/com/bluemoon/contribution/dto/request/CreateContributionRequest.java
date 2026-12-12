
package com.bluemoon.contribution.dto.request;

import com.bluemoon.payment.entity.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateContributionRequest(
        @NotNull Long campaignId,

        @NotNull Long apartmentId,

        @NotNull
        @DecimalMin("0.01")
        BigDecimal amount,

        @NotNull
        LocalDate contributionDate,

        @NotNull
        PaymentMethod method,

        @Size(max = 500)
        String note
) {}
