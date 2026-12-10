package com.example.demo.fee.controller;

import com.example.demo.fee.dto.request.CreateFeePriceRequest;
import com.example.demo.fee.dto.request.CreateFeeTypeRequest;
import com.example.demo.fee.dto.request.UpdateFeeTypeRequest;
import com.example.demo.fee.dto.response.FeePriceResponse;
import com.example.demo.fee.dto.response.FeeTypeResponse;
import com.example.demo.fee.service.FeeTypeService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/fee-types")
public class FeeTypeController {

    private final FeeTypeService service;

    public FeeTypeController(FeeTypeService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FeeTypeResponse create(@Valid @RequestBody CreateFeeTypeRequest request) {
        return service.create(request);
    }

    @GetMapping
    public List<FeeTypeResponse> search(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Boolean mandatory
    ) {
        return service.search(code, name, category, status, mandatory);
    }

    @GetMapping("/{id}")
    public FeeTypeResponse findById(@PathVariable Long id) {
        return service.findById(id);
    }

    @PutMapping("/{id}")
    public FeeTypeResponse update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateFeeTypeRequest request
    ) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/deactivate")
    public FeeTypeResponse deactivate(@PathVariable Long id) {
        return service.deactivate(id);
    }

    @PostMapping("/{id}/prices")
    @ResponseStatus(HttpStatus.CREATED)
    public FeePriceResponse addPrice(
            @PathVariable Long id,
            @Valid @RequestBody CreateFeePriceRequest request
    ) {
        return service.addPrice(id, request);
    }

    @GetMapping("/{id}/prices")
    public List<FeePriceResponse> prices(@PathVariable Long id) {
        return service.prices(id);
    }

    @GetMapping("/{id}/prices/effective")
    public FeePriceResponse effectivePrice(
            @PathVariable Long id,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date
    ) {
        return service.effectivePrice(id, date);
    }
}
