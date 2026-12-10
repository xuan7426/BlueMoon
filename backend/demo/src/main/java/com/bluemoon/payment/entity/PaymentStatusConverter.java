package com.bluemoon.payment.entity;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class PaymentStatusConverter implements AttributeConverter<PaymentStatus, String> {
    @Override
    public String convertToDatabaseColumn(PaymentStatus status) {
        if (status == null) {
            return null;
        }
        return status == PaymentStatus.CANCELLED || status == PaymentStatus.VOIDED
                ? "VOIDED"
                : "CONFIRMED";
    }

    @Override
    public PaymentStatus convertToEntityAttribute(String value) {
        if (value == null) {
            return null;
        }
        return "VOIDED".equals(value) ? PaymentStatus.CANCELLED : PaymentStatus.CONFIRMED;
    }
}
