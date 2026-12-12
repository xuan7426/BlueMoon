package com.bluemoon.receipt.mapper;

import com.bluemoon.payment.entity.Payment;
import com.bluemoon.receipt.dto.response.ReceiptResponse;
import com.bluemoon.receipt.entity.Receipt;

public final class ReceiptMapper {
    private ReceiptMapper() {}

    public static ReceiptResponse toResponse(Receipt receipt, Payment payment) {
        var receivable = payment.getReceivable();
        return new ReceiptResponse(payment.getId(), receipt.getCode(), payment.getCode(),
                receivable == null || receivable.getApartment() == null ? null : receivable.getApartment().getCode(),
                receivable == null || receivable.getFeeType() == null ? "Khoản thu không xác định" : receivable.getFeeType().getName(),
                receivable == null || receivable.getFeePeriod() == null ? "Kỳ thu không xác định" : receivable.getFeePeriod().getName(),
                receipt.getAmount(), payment.getPaymentDate(),
                payment.getMethod() == null ? null : payment.getMethod().name(),
                payment.getRecordedBy() == null ? null : payment.getRecordedBy().getUsername(),
                receipt.getStatus(), receipt.getPayerName(), payment.getBankTransactionRef(), receipt.getNote());
    }
}
