
package com.example.demo.common;

import java.time.Instant;
import java.util.Map;

public record ValidationErrorResponse(
        Instant timestamp,
        int status,
        String error,
        String message,
        Map<String, String> fieldErrors,
        String path
) {

    public ValidationErrorResponse(
            int status,
            String error,
            String message,
            Map<String, String> fieldErrors,
            String path
    ) {
        this(
                Instant.now(),
                status,
                error,
                message,
                fieldErrors,
                path
        );
    }
}
