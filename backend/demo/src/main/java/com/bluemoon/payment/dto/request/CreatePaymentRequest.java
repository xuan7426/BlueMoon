package com.bluemoon.payment.dto.request;
import com.bluemoon.payment.entity.PaymentMethod;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
public record CreatePaymentRequest(@NotNull Long receivableId,@NotNull @DecimalMin(value="0.01") BigDecimal amount,@NotNull LocalDate paymentDate,@NotNull PaymentMethod method,@Size(max=500) String note) {}
