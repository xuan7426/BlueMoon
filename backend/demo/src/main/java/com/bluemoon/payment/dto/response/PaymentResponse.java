package com.bluemoon.payment.dto.response;

import com.bluemoon.payment.entity.PaymentMethod;
import com.bluemoon.payment.entity.PaymentStatus;
import java.math.BigDecimal;
import java.time.LocalDate;

public record PaymentResponse(
        Long id, String code, String receiptNumber, Long receivableId, String apartmentCode,
        BigDecimal amount, LocalDate paymentDate, PaymentMethod method, PaymentStatus status,
        String recordedBy, String payerName, String bankTransactionRef, String feeTypeName, String feePeriodName
) {}
