package com.bluemoon.auth.dto.response;

/** Kết quả đăng nhập: gửi token qua header "Authorization: Bearer <accessToken>". */
public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresInSeconds,
        AdminProfileResponse admin) {
}
