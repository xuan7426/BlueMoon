
package com.example.demo.common;

import jakarta.validation.ConstraintViolationException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.http.converter.HttpMessageNotReadableException;

import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import jakarta.servlet.http.HttpServletRequest;

import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    // 404 - Không tìm thấy tài nguyên.
    @ExceptionHandler(NotFoundException.class)
    public ResponseEntity<ValidationErrorResponse> handleNotFound(
            NotFoundException exception,
            HttpServletRequest request
    ) {
        return buildResponse(
                HttpStatus.NOT_FOUND,
                exception.getMessage(),
                Map.of(),
                request
        );
    }

    // 400 - Lỗi validation từ @Valid.
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ValidationErrorResponse> handleValidation(
            MethodArgumentNotValidException exception,
            HttpServletRequest request
    ) {
        Map<String, String> errors = new LinkedHashMap<>();

        exception.getBindingResult().getFieldErrors()
                .forEach(error ->
                        errors.putIfAbsent(
                                error.getField(),
                                error.getDefaultMessage()
                        )
                );

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Dữ liệu đầu vào không hợp lệ",
                errors,
                request
        );
    }

    // 400 - Lỗi validation từ các constraint.
    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ValidationErrorResponse> handleConstraintViolation(
            ConstraintViolationException exception,
            HttpServletRequest request
    ) {
        Map<String, String> errors = new LinkedHashMap<>();

        exception.getConstraintViolations()
                .forEach(violation ->
                        errors.put(
                                violation.getPropertyPath().toString(),
                                violation.getMessage()
                        )
                );

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Dữ liệu không đáp ứng yêu cầu",
                errors,
                request
        );
    }

    // 400 - JSON gửi lên không hợp lệ.
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ValidationErrorResponse> handleInvalidJson(
            HttpMessageNotReadableException exception,
            HttpServletRequest request
    ) {
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Request body không hợp lệ hoặc không đúng định dạng",
                Map.of(),
                request
        );
    }

    // 403 - Không có quyền truy cập.
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ValidationErrorResponse> handleAccessDenied(
            AccessDeniedException exception,
            HttpServletRequest request
    ) {
        return buildResponse(
                HttpStatus.FORBIDDEN,
                "Bạn không có quyền thực hiện thao tác này",
                Map.of(),
                request
        );
    }

    // 401 - Chưa xác thực.
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ValidationErrorResponse> handleAuthentication(
            AuthenticationException exception,
            HttpServletRequest request
    ) {
        return buildResponse(
                HttpStatus.UNAUTHORIZED,
                "Yêu cầu xác thực thất bại",
                Map.of(),
                request
        );
    }

    // 500 - Lỗi không xác định.
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ValidationErrorResponse> handleGeneralException(
            Exception exception,
            HttpServletRequest request
    ) {
        // Không trả stack trace hoặc thông tin nội bộ cho Frontend.
        return buildResponse(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Đã xảy ra lỗi hệ thống",
                Map.of(),
                request
        );
    }

    // Hàm dùng chung để tạo response.
    private ResponseEntity<ValidationErrorResponse> buildResponse(
            HttpStatus status,
            String message,
            Map<String, String> errors,
            HttpServletRequest request
    ) {
        ValidationErrorResponse response =
                new ValidationErrorResponse(
                        status.value(),
                        status.getReasonPhrase(),
                        message,
                        errors,
                        request.getRequestURI()
                );

        return ResponseEntity.status(status).body(response);
    }
}
