
package com.bluemoon.parking.controller;

import com.bluemoon.parking.service.*;
import com.bluemoon.parking.dto.*;
import com.bluemoon.parking.entity.ParkingRate;
import com.bluemoon.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

import java.util.*;

@RestController
@RequestMapping("/api/parking-fees")
public class ParkingController {

    private final ParkingService service;

    public ParkingController(ParkingService service) {
        this.service = service;
    }

    @GetMapping("/rates")
    public ApiResponse<List<ParkingRate>> rates() {
        return ApiResponse.ok(service.listRates());
    }

    @PostMapping("/rates")
    public ApiResponse<ParkingRate> saveRate(
            @Valid @RequestBody ParkingRateRequest request
    ) {
        return ApiResponse.ok(service.saveRate(request));
    }

    @PostMapping("/generate")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<List<Map<String, Object>>> generate(
            @Valid @RequestBody ParkingGenerateRequest request
    ) {
        return ApiResponse.ok(service.generate(request));
    }

    @PostMapping("/preview")
    public ApiResponse<Map<String, Object>> preview(
            @RequestBody Map<String, Object> payload
    ) {
        return ApiResponse.ok(service.preview(
                Objects.toString(payload.get("period"), null),
                Objects.toString(payload.get("apartmentCode"), null),
                Objects.toString(payload.get("vehicleType"), null)
        ));
    }

    @GetMapping("/summary")
    public ApiResponse<Map<String, Object>> summary(
            @RequestParam(required = false) String period,
            @RequestParam(required = false) String vehicleType
    ) {
        return ApiResponse.ok(service.summary(period, vehicleType));
    }

    @GetMapping("/details")
    public ApiResponse<Map<String, Object>> details(
            @RequestParam(required = false) String period,
            @RequestParam(required = false) String vehicleType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size
    ) {
        Map<String, Object> data = service.searchByPeriodText(
                period, vehicleType, status, keyword
        );

        return ApiResponse.ok(toPage(data, page, size));
    }

    @GetMapping
    public ApiResponse<Map<String, Object>> search(
            @RequestParam(required = false) Long feePeriodId,
            @RequestParam(required = false) String vehicleType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q
    ) {
        return ApiResponse.ok(
                service.search(feePeriodId, vehicleType, status, q)
        );
    }

    @PostMapping("/{id}/payments")
    public ApiResponse<Map<String, Object>> pay(
            @PathVariable Long id,
            @Valid @RequestBody ParkingPaymentRequest request
    ) {
        return ApiResponse.ok(service.pay(id, request));
    }

    private Map<String, Object> toPage(
            Map<String, Object> data,
            Integer requestedPage,
            Integer requestedSize
    ) {
        int page = requestedPage == null ? 0 : Math.max(0, requestedPage);
        int size = requestedSize == null ? 10 : Math.max(1, requestedSize);

        List<?> all = (List<?>) data.get("items");
        int total = all.size();
        int from = Math.min(page * size, total);
        int to = Math.min(from + size, total);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("content", all.subList(from, to));
        result.put("page", page);
        result.put("size", size);
        result.put("totalElements", total);
        result.put("totalPages", (int) Math.ceil((double) total / size));
        result.put("totalDue", data.get("totalDue"));
        result.put("totalPaid", data.get("totalPaid"));
        result.put("totalOutstanding", data.get("totalOutstanding"));
        return result;
    }
}
