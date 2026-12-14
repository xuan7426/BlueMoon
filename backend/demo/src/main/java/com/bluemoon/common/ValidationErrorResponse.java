package com.bluemoon.common;

/** Một lỗi validation theo field, dùng cho @Valid / Jakarta Validation. */
public record ValidationErrorResponse(String field, String message) {
}
