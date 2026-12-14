package com.bluemoon.succession.controller;

import com.bluemoon.common.PageResponse;
import com.bluemoon.succession.dto.DesignateSuccessorRequest;
import com.bluemoon.succession.dto.SubmitInspectionReportRequest;
import com.bluemoon.succession.service.RootAdminSuccessionService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/succession")
public class RootAdminSuccessionController {
    private final RootAdminSuccessionService service;
    public RootAdminSuccessionController(RootAdminSuccessionService service) { this.service = service; }

    @GetMapping("/eligible-admins")
    @PreAuthorize("hasRole('ADMIN_ROOT')")
    public List<Map<String,Object>> eligibleAdmins() { return service.eligibleAdmins(); }

    @GetMapping("/current")
    @PreAuthorize("hasRole('ADMIN_ROOT')")
    public Map<String,Object> current() { return service.current(); }

    @PutMapping("/successor")
    @PreAuthorize("hasRole('ADMIN_ROOT')")
    public Map<String,Object> designate(@Valid @RequestBody DesignateSuccessorRequest request) { return service.designate(request); }

    @PostMapping("/reports")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String,Object> submitReport(@Valid @RequestBody SubmitInspectionReportRequest request) { return service.submitReport(request); }

    @GetMapping("/reports")
    public PageResponse<Map<String,Object>> reports(@RequestParam(required=false) String status,
            @RequestParam(defaultValue="0") int page, @RequestParam(defaultValue="5") int size) {
        return service.listReports(status, page, size);
    }

    @GetMapping("/reports/{id}")
    public Map<String,Object> reportDetail(@PathVariable Long id) { return service.reportDetail(id); }

    @PostMapping("/reports/{id}/confirm")
    @PreAuthorize("hasRole('ADMIN_ROOT')")
    public Map<String,Object> confirm(@PathVariable Long id) { return service.confirmReport(id); }

    @GetMapping("/status")
    public Map<String,Object> status() { return service.status(); }

    @GetMapping("/transfer-history")
    @PreAuthorize("hasRole('ADMIN_ROOT')")
    public List<Map<String,Object>> transferHistory() { return service.transferHistory(); }
}
