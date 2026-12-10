package com.bluemoon.payment.mapper;

import com.bluemoon.payment.dto.response.PaymentDetailResponse;
import com.bluemoon.payment.dto.response.PaymentResponse;
import com.bluemoon.payment.entity.Payment;

public final class PaymentMapper {
    private PaymentMapper() {}

    public static PaymentResponse toResponse(Payment payment) {
        return new PaymentResponse(payment.getId(), payment.getCode(), payment.getReceiptNumber(),
                payment.getReceivable().getId(), payment.getReceivable().getApartment().getCode(),
                payment.getAmount(), payment.getPaymentDate(), payment.getMethod(), payment.getStatus(),
                payment.getRecordedBy() == null ? null : payment.getRecordedBy().getUsername());
    }

    public static PaymentDetailResponse toDetailResponse(Payment payment) {
        return new PaymentDetailResponse(payment.getId(), payment.getCode(), payment.getReceiptNumber(),
                payment.getReceivable().getId(), payment.getReceivable().getApartment().getCode(),
                payment.getReceivable().getFeeType().getName(), payment.getReceivable().getFeePeriod().getName(),
                payment.getAmount(), payment.getPaymentDate(), payment.getMethod(), payment.getStatus(),
                payment.getRecordedBy() == null ? null : payment.getRecordedBy().getUsername(),
                payment.getNote(), payment.getCreatedAt());
    }
}
