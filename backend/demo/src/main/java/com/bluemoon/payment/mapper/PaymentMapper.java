package com.bluemoon.payment.mapper;

import com.bluemoon.payment.dto.response.PaymentDetailResponse;
import com.bluemoon.payment.dto.response.PaymentResponse;
import com.bluemoon.payment.entity.Payment;

public final class PaymentMapper {
    private PaymentMapper() {}

    public static PaymentResponse toResponse(Payment payment) {
        var receivable = payment.getReceivable();
        return new PaymentResponse(payment.getId(), payment.getCode(), payment.getReceiptNumber(),
                receivable == null ? null : receivable.getId(),
                receivable == null || receivable.getApartment() == null ? null : receivable.getApartment().getCode(),
                payment.getAmount(), payment.getPaymentDate(), payment.getMethod(), payment.getStatus(),
                payment.getRecordedBy() == null ? null : payment.getRecordedBy().getUsername(),
                payment.getPayerName(), payment.getBankTransactionRef(),
                receivable == null || receivable.getFeeType() == null ? "Khoản thu không xác định" : receivable.getFeeType().getName(),
                receivable == null || receivable.getFeePeriod() == null ? "Kỳ thu không xác định" : receivable.getFeePeriod().getName());
    }

    public static PaymentDetailResponse toDetailResponse(Payment payment) {
        var receivable = payment.getReceivable();
        return new PaymentDetailResponse(payment.getId(), payment.getCode(), payment.getReceiptNumber(),
                receivable == null ? null : receivable.getId(),
                receivable == null || receivable.getApartment() == null ? null : receivable.getApartment().getCode(),
                receivable == null || receivable.getFeeType() == null ? "Khoản thu không xác định" : receivable.getFeeType().getName(),
                receivable == null || receivable.getFeePeriod() == null ? "Kỳ thu không xác định" : receivable.getFeePeriod().getName(),
                payment.getAmount(), payment.getPaymentDate(), payment.getMethod(), payment.getStatus(),
                payment.getRecordedBy() == null ? null : payment.getRecordedBy().getUsername(),
                payment.getNote(), payment.getCreatedAt(), payment.getPayerName(), payment.getBankTransactionRef());
    }
}
