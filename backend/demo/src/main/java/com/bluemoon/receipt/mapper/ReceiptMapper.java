package com.bluemoon.receipt.mapper;

import com.bluemoon.payment.entity.Payment;
import com.bluemoon.receipt.dto.response.ReceiptResponse;
import com.bluemoon.receipt.entity.Receipt;

public final class ReceiptMapper {
    private ReceiptMapper() {}

    public static ReceiptResponse toResponse(Receipt receipt, Payment payment) {
        return new ReceiptResponse(payment.getId(), receipt.getCode(), payment.getCode(),
                payment.getReceivable().getApartment().getCode(),
                payment.getReceivable().getFeeType().getName(),
                payment.getReceivable().getFeePeriod().getName(), receipt.getAmount(),
                payment.getPaymentDate(), payment.getMethod().name(),
                payment.getRecordedBy() == null ? null : payment.getRecordedBy().getUsername(),
                receipt.getStatus());
    }
}
