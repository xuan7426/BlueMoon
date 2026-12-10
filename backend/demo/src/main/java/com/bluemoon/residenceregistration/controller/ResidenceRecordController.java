package com.bluemoon.residenceregistration.controller;

import com.bluemoon.common.ApiResponse;
import com.bluemoon.common.PageResponse;
import com.bluemoon.residenceregistration.dto.request.CreateResidenceRecordRequest;
import com.bluemoon.residenceregistration.dto.request.UpdateResidenceRecordRequest;
import com.bluemoon.residenceregistration.dto.response.ResidenceRecordResponse;
import com.bluemoon.residenceregistration.entity.ResidenceRecordStatus;
import com.bluemoon.residenceregistration.entity.ResidenceType;
import com.bluemoon.residenceregistration.service.ResidenceRecordService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// UC15: tạm trú/tạm vắng. Đây là quản lý hồ sơ do Admin nhập, không liên quan đăng nhập của cư dân. */
@RestController
@RequestMapping("/api/residence-records")
public class ResidenceRecordController {

    private final ResidenceRecordService residenceRecordService;

    public ResidenceRecordController(ResidenceRecordService residenceRecordService) {
        this.residenceRecordService = residenceRecordService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ResidenceRecordResponse>> create(
            @Valid @RequestBody CreateResidenceRecordRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đã ghi nhận hồ sơ", residenceRecordService.create(request)));
    }

    @PutMapping("/{id}")
    public ApiResponse<ResidenceRecordResponse> update(
            @PathVariable Long id, @Valid @RequestBody UpdateResidenceRecordRequest request) {
        return ApiResponse.ok("Đã cập nhật hồ sơ", residenceRecordService.update(id, request));
    }

    @PutMapping("/{id}/end")
    public ApiResponse<ResidenceRecordResponse> end(@PathVariable Long id) {
        return ApiResponse.ok("Đã kết thúc hồ sơ", residenceRecordService.end(id));
    }

    @GetMapping("/{id}")
    public ApiResponse<ResidenceRecordResponse> get(@PathVariable Long id) {
        return ApiResponse.ok(residenceRecordService.get(id));
    }

    @GetMapping
    public ApiResponse<PageResponse<ResidenceRecordResponse>> search(
            @RequestParam(required = false) Long residentId,
            @RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) ResidenceType type,
            @RequestParam(required = false) ResidenceRecordStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(residenceRecordService.search(residentId, apartmentId, type, status, from, to, page, size));
    }
}
