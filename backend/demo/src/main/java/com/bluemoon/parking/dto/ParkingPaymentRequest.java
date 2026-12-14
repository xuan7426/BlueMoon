
package com.bluemoon.parking.dto;

import com.bluemoon.payment.entity.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ParkingPaymentRequest(
        @NotNull
        @DecimalMin("0.01")
        BigDecimal amount,

        @NotNull
        LocalDate paymentDate,

        @NotNull
        PaymentMethod method,

        @Size(max = 500)
        String note,

        @Size(max = 100)
        String payerName,

        @Size(max = 100)
        String bankTransactionRef
) {}
