package com.bluemoon.succession.service;

import com.bluemoon.auth.entity.*;
import com.bluemoon.auth.repository.AdminUserRepository;
import com.bluemoon.common.BusinessException;
import com.bluemoon.common.NotFoundException;
import com.bluemoon.common.PageResponse;
import com.bluemoon.security.CurrentUser;
import com.bluemoon.succession.dto.*;
import com.bluemoon.succession.entity.*;
import com.bluemoon.succession.repository.*;
import java.time.OffsetDateTime;
import java.util.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RootAdminSuccessionService {
    private static final Short CONFIG_ID = 1;
    private static final long CONFIRMATION_WINDOW_DAYS = 7;
    private final RootAdminSuccessionRepository configs;
    private final RootAdminInspectionReportRepository reports;
    private final RootAdminTransferHistoryRepository history;
    private final AdminUserRepository admins;
    private final CurrentUser currentUser;

    public RootAdminSuccessionService(RootAdminSuccessionRepository configs,
            RootAdminInspectionReportRepository reports, RootAdminTransferHistoryRepository history,
            AdminUserRepository admins, CurrentUser currentUser) {
        this.configs = configs; this.reports = reports; this.history = history;
        this.admins = admins; this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public List<Map<String,Object>> eligibleAdmins() {
        requireRoot();
        return admins.findAllByRoleAndStatusOrderByFullNameAsc(AdminRole.ADMIN, AdminStatus.ACTIVE)
                .stream().map(this::adminView).toList();
    }

    @Transactional
    public Map<String,Object> current() {
        requireRoot();
        RootAdminSuccession cfg = config();
        Map<String,Object> result = new LinkedHashMap<>();
        result.put("rootAdmin", adminView(cfg.getRootAdmin()));
        result.put("successor", adminView(cfg.getSuccessor()));
        result.put("lastConfirmedAt", cfg.getLastConfirmedAt());
        result.put("designatedAt", cfg.getDesignatedAt());
        result.put("designatedBy", cfg.getDesignatedBy() == null ? null : cfg.getDesignatedBy().getFullName());
        return result;
    }

    @Transactional
    public Map<String,Object> designate(DesignateSuccessorRequest request) {
        requireRoot();
        RootAdminSuccession cfg = config();
        AdminUser successor = admins.findById(request.successorId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy Admin được chọn làm kế nhiệm"));
        if (successor.getRole() != AdminRole.ADMIN || successor.getStatus() != AdminStatus.ACTIVE)
            throw BusinessException.badRequest("Chỉ ADMIN đang hoạt động mới đủ điều kiện kế nhiệm");
        if (cfg.getRootAdmin() != null && Objects.equals(cfg.getRootAdmin().getId(), successor.getId()))
            throw BusinessException.badRequest("ADMIN_ROOT hiện tại không thể tự chỉ định chính mình");
        cfg.setSuccessor(successor);
        cfg.setDesignatedAt(OffsetDateTime.now());
        cfg.setDesignatedBy(admins.findById(currentUser.adminId()).orElseThrow());
        configs.save(cfg);
        return adminView(successor);
    }

    @Transactional
    public Map<String,Object> submitReport(SubmitInspectionReportRequest request) {
        if (currentUser.role() != AdminRole.ADMIN)
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ ADMIN mới được gửi báo cáo kiểm tra");
        RootAdminSuccession cfg = config();
        if (cfg.getRootAdmin() == null) throw BusinessException.conflict("Chưa cấu hình tài khoản ADMIN_ROOT");
        RootAdminInspectionReport report = new RootAdminInspectionReport();
        report.setSender(admins.findById(currentUser.adminId()).orElseThrow());
        report.setRootAdmin(cfg.getRootAdmin());
        report.setContent(request.content().trim());
        return reportView(reports.save(report));
    }

    @Transactional(readOnly = true)
    public PageResponse<Map<String,Object>> listReports(String status, int page, int size) {
        if (page < 0 || size < 1 || size > 100) throw BusinessException.badRequest("Thông số phân trang không hợp lệ");
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "sentAt"));
        Page<RootAdminInspectionReport> result;
        if (status != null && !status.isBlank()) {
            result = currentUser.role() == AdminRole.ADMIN_ROOT
                    ? reports.findAllByStatusOrderBySentAtDesc(status, pageable)
                    : reports.findBySender_IdAndStatusOrderBySentAtDesc(currentUser.adminId(), status, pageable);
        } else {
            result = currentUser.role() == AdminRole.ADMIN_ROOT
                    ? reports.findAllByOrderBySentAtDesc(pageable)
                    : reports.findBySender_IdOrderBySentAtDesc(currentUser.adminId(), pageable);
        }
        return PageResponse.from(result, this::reportView);
    }

    @Transactional(readOnly = true)
    public Map<String,Object> reportDetail(Long id) {
        RootAdminInspectionReport report = reports.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy báo cáo"));
        if (currentUser.role() != AdminRole.ADMIN_ROOT && !Objects.equals(report.getSender().getId(), currentUser.adminId()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền xem báo cáo này");
        return reportView(report);
    }

    @Transactional
    public Map<String,Object> confirmReport(Long id) {
        requireRoot();
        RootAdminInspectionReport report = reports.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy báo cáo"));
        if (!"PENDING".equals(report.getStatus())) throw BusinessException.conflict("Báo cáo không còn ở trạng thái chờ xác nhận");
        AdminUser root = admins.findById(currentUser.adminId()).orElseThrow();
        OffsetDateTime now = OffsetDateTime.now();
        report.setStatus("CONFIRMED"); report.setConfirmedAt(now); report.setConfirmedBy(root);
        RootAdminSuccession cfg = config(); cfg.setLastConfirmedAt(now); configs.save(cfg);
        return reportView(reports.save(report));
    }

    @Transactional
    public Map<String,Object> status() {
        RootAdminSuccession cfg = config();
        OffsetDateTime now = OffsetDateTime.now();
        OffsetDateTime last = cfg.getLastConfirmedAt();
        OffsetDateTime due = last.plusDays(CONFIRMATION_WINDOW_DAYS);
        long remaining = Math.max(0, java.time.Duration.between(now, due).toMillis());
        long window = java.time.Duration.ofDays(CONFIRMATION_WINDOW_DAYS).toMillis();
        long pending = reports.countByStatus("PENDING");
        String heartbeat = remaining == 0 ? "Quá hạn" : pending > 0 ? "Chờ xác nhận" : "Đang hoạt động";
        Map<String,Object> result = new LinkedHashMap<>();
        result.put("rootAdmin", adminView(cfg.getRootAdmin()));
        result.put("lastConfirmedAt", last); result.put("nextConfirmDueAt", due);
        result.put("remainingMs", remaining); result.put("progressPercent", Math.max(0, Math.min(100, Math.round((double) remaining / window * 100))));
        result.put("heartbeatStatus", heartbeat);
        if (currentUser.role() == AdminRole.ADMIN_ROOT) {
            result.put("successor", adminView(cfg.getSuccessor()));
            result.put("designatedAt", cfg.getDesignatedAt());
            result.put("designatedBy", cfg.getDesignatedBy() == null ? null : cfg.getDesignatedBy().getFullName());
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<Map<String,Object>> transferHistory() {
        requireRoot();
        return history.findAllByOrderByTransferredAtDesc().stream().map(item -> {
            Map<String,Object> row = new LinkedHashMap<>(); row.put("id", item.getId());
            row.put("fromUser", item.getFromAdmin().getFullName()); row.put("toUser", item.getToAdmin().getFullName());
            row.put("triggerType", item.getTriggerType()); row.put("reason", item.getReason()); row.put("transferredAt", item.getTransferredAt()); return row;
        }).toList();
    }

    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void processExpiredSuccession() {
        RootAdminSuccession cfg = configs.findById(CONFIG_ID).orElse(null);
        if (cfg == null || cfg.getRootAdmin() == null || cfg.getSuccessor() == null || cfg.getLastConfirmedAt() == null) return;
        if (OffsetDateTime.now().isBefore(cfg.getLastConfirmedAt().plusDays(CONFIRMATION_WINDOW_DAYS))) return;
        AdminUser oldRoot = cfg.getRootAdmin(); AdminUser next = cfg.getSuccessor();
        if (next.getRole() != AdminRole.ADMIN || next.getStatus() != AdminStatus.ACTIVE) { cfg.setSuccessor(null); configs.save(cfg); return; }
        oldRoot.setRole(AdminRole.ADMIN); admins.saveAndFlush(oldRoot);
        next.setRole(AdminRole.ADMIN_ROOT); admins.saveAndFlush(next);
        RootAdminTransferHistory transfer = new RootAdminTransferHistory();
        transfer.setFromAdmin(oldRoot); transfer.setToAdmin(next); transfer.setTriggerType("AUTO_7_DAY_TIMEOUT");
        transfer.setReason("Tự động chuyển quyền do ADMIN_ROOT không xác nhận hoạt động trong thời hạn 7 ngày.");
        history.save(transfer);
        cfg.setRootAdmin(next); cfg.setSuccessor(null); cfg.setDesignatedAt(null); cfg.setDesignatedBy(null); cfg.setLastConfirmedAt(OffsetDateTime.now());
        configs.save(cfg);
    }

    private RootAdminSuccession config() {
        return configs.findById(CONFIG_ID).orElseGet(() -> {
            RootAdminSuccession created = new RootAdminSuccession(); created.setId(CONFIG_ID);
            AdminUser root = admins.findFirstByRole(AdminRole.ADMIN_ROOT).orElse(null);
            created.setRootAdmin(root); created.setLastConfirmedAt(OffsetDateTime.now());
            return configs.save(created);
        });
    }
    private void requireRoot() { if (currentUser.role() != AdminRole.ADMIN_ROOT) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ ADMIN_ROOT mới có quyền thực hiện thao tác này"); }
    private Map<String,Object> adminView(AdminUser admin) {
        if (admin == null) return null; Map<String,Object> m = new LinkedHashMap<>();
        m.put("id", admin.getId()); m.put("username", admin.getUsername()); m.put("fullName", admin.getFullName());
        m.put("phone", admin.getPhone()); m.put("role", admin.getRole().name()); m.put("status", admin.getStatus().name()); return m;
    }
    private Map<String,Object> reportView(RootAdminInspectionReport r) {
        Map<String,Object> m = new LinkedHashMap<>(); m.put("id", r.getId()); m.put("senderId", r.getSender().getId());
        m.put("senderName", r.getSender().getFullName()); m.put("rootAdminId", r.getRootAdmin().getId());
        m.put("rootAdminName", r.getRootAdmin().getFullName()); m.put("content", r.getContent()); m.put("status", r.getStatus());
        m.put("sentAt", r.getSentAt()); m.put("confirmedAt", r.getConfirmedAt());
        m.put("confirmedBy", r.getConfirmedBy() == null ? null : r.getConfirmedBy().getFullName()); return m;
    }
}
