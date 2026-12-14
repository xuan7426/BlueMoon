package com.bluemoon.auth.service;

import com.bluemoon.auth.dto.request.AdminRegisterRequest;
import com.bluemoon.auth.dto.request.LoginRequest;
import com.bluemoon.auth.dto.response.AdminProfileResponse;
import com.bluemoon.auth.dto.response.AuthResponse;
import com.bluemoon.auth.entity.AdminRole;
import com.bluemoon.auth.entity.AdminStatus;
import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.auth.mapper.AdminUserMapper;
import com.bluemoon.auth.repository.AdminUserRepository;
import com.bluemoon.common.BusinessException;
import com.bluemoon.common.NotFoundException;
import com.bluemoon.security.AdminPrincipal;
import com.bluemoon.security.CurrentUser;
import com.bluemoon.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AdminUserRepository adminUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final AdminUserMapper mapper;
    private final CurrentUser currentUser;

    public AuthService(AdminUserRepository adminUserRepository, PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager, JwtService jwtService,
                       AdminUserMapper mapper, CurrentUser currentUser) {
        this.adminUserRepository = adminUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.mapper = mapper;
        this.currentUser = currentUser;
    }

    /**
     * UC01. Chỉ ADMIN_ROOT được gọi (kiểm tra ở Controller). Tài khoản tạo ra luôn có vai trò ADMIN;
     * ADMIN_ROOT duy nhất do người triển khai khởi tạo.
     */

    @Transactional
    public AdminProfileResponse register(AdminRegisterRequest request) {
        if (!request.password().equals(request.confirmPassword())) {
            throw BusinessException.badRequest("Mật khẩu xác nhận không khớp");
        }

        String username = request.username().trim();
        if (adminUserRepository.existsByUsername(username)) {
            throw BusinessException.conflict("Tên đăng nhập đã tồn tại");
        }

        String citizenId = request.citizenId().trim();

        if (!citizenId.matches("^[0-9]{12}$")) {
            throw BusinessException.badRequest(
                    "Số CCCD phải gồm đúng 12 chữ số"
            );
        }

        if (adminUserRepository.existsByCitizenId(citizenId)) {
            throw BusinessException.conflict(
                    "Số CCCD đã được sử dụng"
            );
        }

        String email = normalize(request.email());
        if (email != null && adminUserRepository.existsByEmailIgnoreCase(email)) {
            throw BusinessException.conflict("Email đã được sử dụng");
        }

        AdminUser user = new AdminUser();
        user.setUsername(username);
        user.setCitizenId(citizenId);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(normalize(request.phone()));
        user.setRole(AdminRole.ADMIN);
        user.setStatus(AdminStatus.ACTIVE);

        return mapper.toProfile(adminUserRepository.save(user));
    }


    /** UC02. Thông báo lỗi chung cho sai thông tin và tài khoản bị khóa để không lộ trạng thái tài khoản. */
    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(request.username().trim(), request.password()));
        } catch (AuthenticationException ex) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "AUTH_FAILED",
                    "Tên đăng nhập hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa");
        }
        AdminPrincipal principal = (AdminPrincipal) authentication.getPrincipal();
        AdminUser user = adminUserRepository.findById(principal.getAdminId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản"));
        return new AuthResponse(jwtService.generateToken(principal), "Bearer",
                jwtService.getExpirationSeconds(), mapper.toProfile(user));
    }

    @Transactional(readOnly = true)
    public AdminProfileResponse me() {
        return mapper.toProfile(adminUserRepository.findById(currentUser.adminId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản")));
    }

    private static String normalize(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
