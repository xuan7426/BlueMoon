package com.bluemoon.residentrecord.controller;

import com.bluemoon.common.ApiResponse;
import com.bluemoon.common.PageResponse;
import com.bluemoon.residentrecord.dto.request.CreateResidentChangeRequest;
import com.bluemoon.residentrecord.dto.response.ResidentChangeResponse;
import com.bluemoon.residentrecord.entity.ResidentChangeType;
import com.bluemoon.residentrecord.service.ResidentChangeService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// UC14. Sổ biến động chỉ thêm mới và tra cứu, không có sửa/xóa để bảo toàn lịch sử.
@RestController
@RequestMapping("/api/resident-changes")
public class ResidentChangeController {

    private final ResidentChangeService residentChangeService;

    public ResidentChangeController(ResidentChangeService residentChangeService) {
        this.residentChangeService = residentChangeService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ResidentChangeResponse>> create(
            @Valid @RequestBody CreateResidentChangeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đã ghi nhận biến động nhân khẩu", residentChangeService.create(request)));
    }

    @GetMapping("/{id}")
    public ApiResponse<ResidentChangeResponse> get(@PathVariable Long id) {
        return ApiResponse.ok(residentChangeService.get(id));
    }

    @GetMapping
    public ApiResponse<PageResponse<ResidentChangeResponse>> search(
            @RequestParam(required = false) Long residentId,
            @RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) ResidentChangeType type,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(residentChangeService.search(residentId, apartmentId, type, from, to, page, size));
    }
}
