package com.bluemoon.receipt.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ReceiptResponse(
        Long paymentId, String receiptNumber, String paymentCode, String apartmentCode,
        String feeTypeName, String feePeriodName, BigDecimal amount, LocalDate paymentDate,
        String paymentMethod, String recordedBy, String status, String payerName,
        String bankTransactionRef, String note
) {}
