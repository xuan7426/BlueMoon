package com.bluemoon.common;

import java.util.List;

/**
 * Cấu trúc response chuẩn của toàn bộ API.
 * Thành công: success=true, data chứa kết quả.
 * Lỗi: success=false, message mô tả lỗi, errors (nếu có) liệt kê lỗi theo field.
 */
public record ApiResponse<T>(boolean success, String message, T data, List<ValidationErrorResponse> errors) {

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, "Thành công", data, null);
    }

    public static <T> ApiResponse<T> ok(String message, T data) {
        return new ApiResponse<>(true, message, data, null);
    }

    public static <T> ApiResponse<T> error(String message) {
        return new ApiResponse<>(false, message, null, null);
    }

    public static <T> ApiResponse<T> error(String message, List<ValidationErrorResponse> errors) {
        return new ApiResponse<>(false, message, null, errors);
    }
}
