package com.bluemoon.payment.entity;

/**
 * CANCELLED is retained as the API/application value for a voided payment.
 * VOIDED is also accepted as a compatibility alias for callers using the
 * database terminology from V5.
 */
public enum PaymentStatus {
    CONFIRMED,
    CANCELLED,
    VOIDED
}
