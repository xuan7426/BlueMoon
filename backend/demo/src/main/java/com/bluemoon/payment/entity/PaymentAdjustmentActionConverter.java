package com.bluemoon.payment.entity;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class PaymentAdjustmentActionConverter implements AttributeConverter<String, String> {
    @Override
    public String convertToDatabaseColumn(String action) {
        return "CANCEL".equals(action) ? "VOID" : action;
    }

    @Override
    public String convertToEntityAttribute(String value) {
        return "VOID".equals(value) ? "CANCEL" : value;
    }
}
