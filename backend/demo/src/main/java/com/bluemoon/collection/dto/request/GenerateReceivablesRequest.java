package com.bluemoon.collection.dto.request;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;
public record GenerateReceivablesRequest(@NotNull Long feePeriodId,@NotNull Long feeTypeId,List<@NotNull Long> apartmentIds,@DecimalMin("0.00") BigDecimal suggestedAmount) {}
