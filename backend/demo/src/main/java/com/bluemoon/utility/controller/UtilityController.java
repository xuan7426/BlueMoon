package com.bluemoon.utility.controller;

import com.bluemoon.common.ApiResponse;
import com.bluemoon.utility.dto.UpdateUtilityTypeRequest;
import com.bluemoon.utility.dto.UtilityNoticeRequest;
import com.bluemoon.utility.dto.UtilityReadingRequest;
import com.bluemoon.utility.dto.UtilityTypeRequest;
import com.bluemoon.utility.entity.UtilityServiceType;
import com.bluemoon.utility.service.UtilityService;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/utilities")
public class UtilityController {

    private final UtilityService service;
    private final com.bluemoon.utility.repository.UtilityServiceTypeRepository types;

    public UtilityController(
            UtilityService service,
            com.bluemoon.utility.repository.UtilityServiceTypeRepository types) {
        this.service = service;
        this.types = types;
    }

    @GetMapping("/types")
    public ApiResponse<List<UtilityServiceType>> types() {
        return ApiResponse.ok(types.findAll());
    }

    @PostMapping("/types")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<UtilityServiceType> createType(
            @Valid @RequestBody UtilityTypeRequest request) {
        return ApiResponse.ok(service.createType(request));
    }

    @PutMapping("/types/{id}")
    public ApiResponse<UtilityServiceType> updateType(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUtilityTypeRequest request) {
        return ApiResponse.ok(service.updateType(id, request));
    }

    @PostMapping("/readings")
    public ApiResponse<?> saveReading(
            @Valid @RequestBody UtilityReadingRequest request) {
        return ApiResponse.ok(service.saveReading(request));
    }

    @GetMapping("/readings")
    public ApiResponse<List<Map<String, Object>>> searchReadings(
            @RequestParam Long feePeriodId,
            @RequestParam(required = false) Long serviceTypeId,
            @RequestParam(required = false) String q) {
        return ApiResponse.ok(
                service.searchReadings(feePeriodId, serviceTypeId, q));
    }

    @GetMapping("/charges/preview")
    public ApiResponse<Map<String, Object>> previewBatch(
            @RequestParam Long serviceTypeId,
            @RequestParam Long feePeriodId) {
        return ApiResponse.ok(service.previewBatch(serviceTypeId, feePeriodId));
    }

    @PostMapping("/charges/generate")
    public ApiResponse<Map<String, Object>> generateBatch(
            @RequestParam Long serviceTypeId,
            @RequestParam Long feePeriodId) {
        return ApiResponse.ok(service.generateBatch(serviceTypeId, feePeriodId));
    }

    @PostMapping("/charges")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> generateCharge(
            @RequestParam Long apartmentId,
            @RequestParam Long serviceTypeId,
            @RequestParam Long feePeriodId) {
        return ApiResponse.ok(
                service.generateCharge(apartmentId, serviceTypeId, feePeriodId));
    }

    @GetMapping("/charges")
    public ApiResponse<Map<String, Object>> searchCharges(
            @RequestParam(required = false) Long feePeriodId,
            @RequestParam(required = false) Long serviceTypeId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q) {
        return ApiResponse.ok(
                service.search(feePeriodId, serviceTypeId, status, q));
    }

    @PostMapping("/charges/{id}/payments")
    public ApiResponse<Map<String, Object>> pay(
            @PathVariable Long id,
            @RequestParam BigDecimal amount) {
        return ApiResponse.ok(service.pay(id, amount));
    }

    @PostMapping("/notices")
    public ApiResponse<?> createNotice(
            @Valid @RequestBody UtilityNoticeRequest request) {
        return ApiResponse.ok(service.createNotice(request));
    }

    @GetMapping("/notices")
    public ApiResponse<?> notices(@RequestParam Long feePeriodId) {
        return ApiResponse.ok(service.notices(feePeriodId));
    }
}
