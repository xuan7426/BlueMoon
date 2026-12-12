package com.bluemoon.adminmanagement.service;

import com.bluemoon.auth.dto.response.AdminProfileResponse;
import com.bluemoon.auth.entity.AdminRole;
import com.bluemoon.auth.entity.AdminStatus;
import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.auth.mapper.AdminUserMapper;
import com.bluemoon.auth.repository.AdminUserRepository;
import com.bluemoon.adminmanagement.dto.request.ResetAdminPasswordRequest;
import com.bluemoon.adminmanagement.dto.request.UpdateAdminRequest;
import com.bluemoon.common.BusinessException;
import com.bluemoon.common.NotFoundException;

import java.util.Locale;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminManagementService {

    private final AdminUserRepository repository;
    private final AdminUserMapper mapper;
    private final PasswordEncoder passwordEncoder;

    public AdminManagementService(
            AdminUserRepository repository,
            AdminUserMapper mapper,
            PasswordEncoder passwordEncoder) {

        this.repository = repository;
        this.mapper = mapper;
        this.passwordEncoder = passwordEncoder;
    }

    // Danh sách ADMIN, hỗ trợ tìm kiếm và lọc trạng thái
    @Transactional(readOnly = true)
    public Page<AdminProfileResponse> getAdmins(
            String keyword,
            AdminStatus status,
            Pageable pageable) {

        Specification<AdminUser> spec =
                (root, query, cb) ->
                        cb.equal(root.get("role"), AdminRole.ADMIN);

        if (status != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("status"), status));
        }

        if (keyword != null && !keyword.isBlank()) {
            String pattern =
                    "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";

            spec = spec.and((root, query, cb) ->
                    cb.or(
                            cb.like(
                                    cb.lower(root.get("username")),
                                    pattern),
                            cb.like(
                                    cb.lower(root.get("fullName")),
                                    pattern),
                            cb.like(
                                    cb.lower(root.get("email")),
                                    pattern)
                    ));
        }

        return repository.findAll(spec, pageable)
                .map(mapper::toProfile);
    }

    // Chi tiết ADMIN
    @Transactional(readOnly = true)
    public AdminProfileResponse getAdmin(Long adminId) {
        return mapper.toProfile(findManagedAdmin(adminId));
    }

    // Cập nhật thông tin ADMIN
    @Transactional
    public AdminProfileResponse updateAdmin(
            Long adminId,
            UpdateAdminRequest request) {

        if (request.fullName() == null
                && request.email() == null
                && request.phone() == null) {

            throw BusinessException.badRequest(
                    "Cần cung cấp ít nhất một trường để cập nhật");
        }

        AdminUser admin = findManagedAdmin(adminId);

        if (request.fullName() != null) {
            if (request.fullName().isBlank()) {
                throw BusinessException.badRequest(
                        "Họ tên không được để trống");
            }

            admin.setFullName(request.fullName().trim());
        }

        if (request.email() != null) {
            String email = normalize(request.email());

            if (email != null
                    && repository.existsByEmailIgnoreCaseAndIdNot(
                            email, adminId)) {

                throw BusinessException.conflict(
                        "Email đã được sử dụng");
            }

            admin.setEmail(email);
        }

        if (request.phone() != null) {
            admin.setPhone(normalize(request.phone()));
        }

        return mapper.toProfile(repository.save(admin));
    }

    // Khóa tài khoản
    @Transactional
    public AdminProfileResponse lockAdmin(Long adminId) {

        AdminUser admin = findManagedAdmin(adminId);

        admin.setStatus(AdminStatus.LOCKED);

        return mapper.toProfile(repository.save(admin));
    }

    // Mở khóa tài khoản
    @Transactional
    public AdminProfileResponse unlockAdmin(Long adminId) {

        AdminUser admin = findManagedAdmin(adminId);

        admin.setStatus(AdminStatus.ACTIVE);

        return mapper.toProfile(repository.save(admin));
    }

    // Đặt lại mật khẩu
    @Transactional
    public void resetPassword(
            Long adminId,
            ResetAdminPasswordRequest request) {

        AdminUser admin = findManagedAdmin(adminId);

        admin.setPasswordHash(
                passwordEncoder.encode(request.newPassword()));

        repository.save(admin);
    }

    /**
     * Chỉ quản lý tài khoản ADMIN.
     * Không cho phép thao tác với ADMIN_ROOT.
     */
    private AdminUser findManagedAdmin(Long adminId) {

        AdminUser admin = repository.findById(adminId)
                .orElseThrow(() ->
                        new NotFoundException(
                                "Không tìm thấy tài khoản Admin"));

        if (admin.getRole() != AdminRole.ADMIN) {
            throw new NotFoundException(
                    "Không tìm thấy tài khoản Admin");
        }

        return admin;
    }

    private static String normalize(String value) {
        return value == null || value.isBlank()
                ? null
                : value.trim();
    }
}