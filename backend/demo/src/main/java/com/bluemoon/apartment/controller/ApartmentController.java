package com.bluemoon.apartment.controller;

import com.bluemoon.apartment.dto.request.CreateApartmentRequest;
import com.bluemoon.apartment.dto.request.UpdateApartmentRequest;
import com.bluemoon.apartment.dto.response.ApartmentDetailResponse;
import com.bluemoon.apartment.dto.response.ApartmentResponse;
import com.bluemoon.apartment.entity.ApartmentStatus;
import com.bluemoon.apartment.service.ApartmentService;
import com.bluemoon.common.ApiResponse;
import com.bluemoon.common.PageResponse;
import com.bluemoon.dto.common.MessageResponse;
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

/** UC05–UC09. */
@RestController
@RequestMapping("/api/apartments")
public class ApartmentController {

    private final ApartmentService apartmentService;

    public ApartmentController(ApartmentService apartmentService) {
        this.apartmentService = apartmentService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ApartmentDetailResponse>> create(
            @Valid @RequestBody CreateApartmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đã thêm căn hộ", apartmentService.create(request)));
    }

    @PutMapping("/{id}")
    public ApiResponse<ApartmentDetailResponse> update(
            @PathVariable Long id, @Valid @RequestBody UpdateApartmentRequest request) {
        return ApiResponse.ok("Đã cập nhật căn hộ", apartmentService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<MessageResponse> delete(@PathVariable Long id) {
        MessageResponse result = apartmentService.delete(id);
        return ApiResponse.ok(result.message(), result);
    }

    @GetMapping("/{id}")
    public ApiResponse<ApartmentDetailResponse> get(@PathVariable Long id) {
        return ApiResponse.ok(apartmentService.get(id));
    }

    @GetMapping
    public ApiResponse<PageResponse<ApartmentResponse>> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer floor,
            @RequestParam(required = false) ApartmentStatus status,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String headName,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(apartmentService.search(keyword, floor, status, type, headName, page, size));
    }
}
