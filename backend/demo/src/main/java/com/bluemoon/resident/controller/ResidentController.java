package com.bluemoon.resident.controller;

import com.bluemoon.common.ApiResponse;
import com.bluemoon.common.PageResponse;
import com.bluemoon.dto.common.MessageResponse;
import com.bluemoon.resident.dto.request.AssignResidentToApartmentRequest;
import com.bluemoon.resident.dto.request.CreateResidentRequest;
import com.bluemoon.resident.dto.request.UpdateResidentRequest;
import com.bluemoon.resident.dto.response.ResidentDetailResponse;
import com.bluemoon.resident.dto.response.ResidentResponse;
import com.bluemoon.resident.entity.ResidentStatus;
import com.bluemoon.resident.service.ResidentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// UC10–UC13, UC28 và quản lý quan hệ hộ gia đình - cư dân.
@RestController
@RequestMapping("/api/residents")
public class ResidentController {

    private final ResidentService residentService;

    public ResidentController(ResidentService residentService) {
        this.residentService = residentService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ResidentDetailResponse>> create(
            @Valid @RequestBody CreateResidentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đã thêm cư dân", residentService.create(request)));
    }

    @PutMapping("/{id}")
    public ApiResponse<ResidentDetailResponse> update(
            @PathVariable Long id, @Valid @RequestBody UpdateResidentRequest request) {
        return ApiResponse.ok("Đã cập nhật thông tin cư dân", residentService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<MessageResponse> delete(@PathVariable Long id) {
        MessageResponse result = residentService.delete(id);
        return ApiResponse.ok(result.message(), result);
    }

    @GetMapping("/{id}")
    public ApiResponse<ResidentDetailResponse> get(@PathVariable Long id) {
        return ApiResponse.ok(residentService.get(id));
    }

    @GetMapping
    public ApiResponse<PageResponse<ResidentResponse>> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String nationalId,
            @RequestParam(required = false) String apartmentCode,
            @RequestParam(required = false) Integer floor,
            @RequestParam(required = false) ResidentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(residentService.search(keyword, nationalId, apartmentCode, floor, status, page, size));
    }

    @PostMapping("/{id}/apartment")
    public ApiResponse<ResidentDetailResponse> assignToApartment(
            @PathVariable Long id, @Valid @RequestBody AssignResidentToApartmentRequest request) {
        return ApiResponse.ok("Đã gắn cư dân vào căn hộ", residentService.assignToApartment(id, request));
    }

    @PutMapping("/{id}/head-of-household")
    public ApiResponse<ResidentDetailResponse> setHouseholdHead(
            @PathVariable Long id, @RequestParam(required = false) String formerHeadRelation) {
        return ApiResponse.ok("Đã đổi chủ hộ", residentService.setHouseholdHead(id, formerHeadRelation));
    }
}
