package com.bluemoon.payment.dto.request;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
public record AdjustPaymentRequest(@NotBlank @Size(max=500) String reason) {}
