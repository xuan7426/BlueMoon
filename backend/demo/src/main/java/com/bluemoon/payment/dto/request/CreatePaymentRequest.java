package com.bluemoon.payment.dto.request;

import com.bluemoon.payment.entity.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record CreatePaymentRequest(
        @NotNull Long receivableId,
        @NotNull @DecimalMin(value = "0.01") BigDecimal amount,
        @NotNull LocalDate paymentDate,
        @NotNull PaymentMethod method,
        @Size(max = 500) String note,
        @Size(max = 100) String payerName,
        @Size(max = 100) String bankTransactionRef
) {
    public CreatePaymentRequest(Long receivableId, BigDecimal amount, LocalDate paymentDate,
                                PaymentMethod method, String note) {
        this(receivableId, amount, paymentDate, method, note, null, null);
    }
}
