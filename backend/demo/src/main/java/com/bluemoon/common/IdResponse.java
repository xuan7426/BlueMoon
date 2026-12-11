package com.bluemoon.common;

/**
 * Response dùng khi API chỉ cần trả về ID của bản ghi vừa tạo.
 */
public record IdResponse(Long id) {
}