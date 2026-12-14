package com.bluemoon.user.service;

import com.bluemoon.auth.dto.response.AdminProfileResponse;
import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.auth.mapper.AdminUserMapper;
import com.bluemoon.auth.repository.AdminUserRepository;
import com.bluemoon.common.BusinessException;
import com.bluemoon.common.NotFoundException;
import com.bluemoon.security.CurrentUser;
import com.bluemoon.user.dto.request.ChangePasswordRequest;
import com.bluemoon.user.dto.request.UpdateAdminProfileRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// UC03–UC04. Chỉ thao tác trên tài khoản của chính Admin đang đăng nhập.
@Service
public class AdminProfileService {

    private final AdminUserRepository adminUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final AdminUserMapper mapper;
    private final CurrentUser currentUser;

    public AdminProfileService(AdminUserRepository adminUserRepository, PasswordEncoder passwordEncoder,
                               AdminUserMapper mapper, CurrentUser currentUser) {
        this.adminUserRepository = adminUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.mapper = mapper;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public AdminProfileResponse getProfile() {
        return mapper.toProfile(loadCurrent());
    }

    @Transactional
    public AdminProfileResponse updateProfile(UpdateAdminProfileRequest request) {
        AdminUser user = loadCurrent();
        String email = blankToNull(request.email());
        if (email != null && adminUserRepository.existsByEmailIgnoreCaseAndIdNot(email, user.getId())) {
            throw BusinessException.conflict("Email đã được sử dụng");
        }
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(blankToNull(request.phone()));
        return mapper.toProfile(adminUserRepository.save(user));
    }

    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        AdminUser user = loadCurrent();
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw BusinessException.badRequest("Mật khẩu hiện tại không đúng");
        }
        if (!request.newPassword().equals(request.confirmNewPassword())) {
            throw BusinessException.badRequest("Mật khẩu xác nhận không khớp");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw BusinessException.badRequest("Mật khẩu mới phải khác mật khẩu hiện tại");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        adminUserRepository.save(user);
    }

    private AdminUser loadCurrent() {
        return adminUserRepository.findById(currentUser.adminId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản"));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
