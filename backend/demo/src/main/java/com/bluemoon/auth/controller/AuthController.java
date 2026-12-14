package com.bluemoon.auth.controller;

import com.bluemoon.auth.dto.request.AdminRegisterRequest;
import com.bluemoon.auth.dto.request.LoginRequest;
import com.bluemoon.auth.dto.response.AdminProfileResponse;
import com.bluemoon.auth.dto.response.AuthResponse;
import com.bluemoon.auth.service.AuthService;
import com.bluemoon.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** UC01–UC02. Không có logout phía server: JWT stateless, Frontend xóa token khi đăng xuất. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @PreAuthorize("hasRole('ADMIN_ROOT')")
    public ResponseEntity<ApiResponse<AdminProfileResponse>> register(@Valid @RequestBody AdminRegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đã tạo tài khoản Admin", authService.register(request)));
    }

    @PostMapping("/login")
    public ApiResponse<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ApiResponse.ok("Đăng nhập thành công", authService.login(request));
    }

    @GetMapping("/me")
    public ApiResponse<AdminProfileResponse> me() {
        return ApiResponse.ok(authService.me());
    }
}
