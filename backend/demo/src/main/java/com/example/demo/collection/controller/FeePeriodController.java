package com.example.demo.collection.controller;

import com.example.demo.collection.dto.request.CreateFeePeriodRequest;
import com.example.demo.collection.dto.request.UpdateFeePeriodStatusRequest;
import com.example.demo.collection.dto.response.FeePeriodResponse;
import com.example.demo.collection.entity.FeePeriodType;
import com.example.demo.collection.service.FeePeriodService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/fee-periods")
public class FeePeriodController {

    private final FeePeriodService service;

    public FeePeriodController(FeePeriodService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FeePeriodResponse create(
            @Valid @RequestBody CreateFeePeriodRequest request
    ) {
        return service.create(request);
    }

    @GetMapping
    public List<FeePeriodResponse> search(
            @RequestParam(required = false) FeePeriodType periodType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate
    ) {
        return service.search(periodType, status, fromDate, toDate);
    }

    @GetMapping("/{id}")
    public FeePeriodResponse findById(@PathVariable Long id) {
        return service.findById(id);
    }

    @PatchMapping("/{id}/status")
    public FeePeriodResponse updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateFeePeriodStatusRequest request
    ) {
        return service.updateStatus(id, request);
    }
}
