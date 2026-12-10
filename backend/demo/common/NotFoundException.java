
package com.example.demo.common;

public class NotFoundException extends RuntimeException {

    public NotFoundException(String message) {
        super(message);
    }

    public NotFoundException(String resourceName, Object resourceId) {
        super(resourceName + " không tồn tại với ID: " + resourceId);
    }
}
