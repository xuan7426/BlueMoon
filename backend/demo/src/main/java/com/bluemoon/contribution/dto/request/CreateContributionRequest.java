package com.bluemoon.contribution.dto.request;
import com.bluemoon.payment.entity.PaymentMethod;import jakarta.validation.constraints.*;import java.math.BigDecimal;import java.time.LocalDate;
public record CreateContributionRequest(@NotNull Long apartmentId,@NotNull Long feePeriodId,@NotNull Long feeTypeId,@NotNull @DecimalMin("0.01") BigDecimal amount,@NotNull LocalDate contributionDate,@NotNull PaymentMethod method,@Size(max=500) String note){}
