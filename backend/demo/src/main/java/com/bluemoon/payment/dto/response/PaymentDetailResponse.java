package com.bluemoon.payment.dto.response;

import com.bluemoon.payment.entity.PaymentMethod;
import com.bluemoon.payment.entity.PaymentStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

public record PaymentDetailResponse(
        Long id, String code, String receiptNumber, Long receivableId,
        String apartmentCode, String feeTypeName, String feePeriodName,
        BigDecimal amount, LocalDate paymentDate, PaymentMethod method,
        PaymentStatus status, String recordedBy, String note, OffsetDateTime createdAt,
        String payerName, String bankTransactionRef
) {}
