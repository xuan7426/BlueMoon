package com.bluemoon.contribution.controller;

import com.bluemoon.contribution.dto.request.CreateContributionRequest;
import com.bluemoon.contribution.dto.response.ContributionResponse;
import com.bluemoon.contribution.entity.ContributionStatus;
import com.bluemoon.contribution.service.ContributionService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/contributions")
public class ContributionController {
    private final ContributionService service;
    public ContributionController(ContributionService service) { this.service = service; }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ContributionResponse create(@Valid @RequestBody CreateContributionRequest request) {
        return service.create(request);
    }

    @GetMapping
    public List<ContributionResponse> search(@RequestParam(required = false) Long campaignId,
            @RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) ContributionStatus status) {
        return service.search(campaignId, apartmentId, fromDate, toDate, status);
    }

    @GetMapping("/campaigns/overview")
    public Map<String, Object> campaignOverview(@RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate) {
        return service.campaignOverview(keyword, status, fromDate, toDate);
    }

    @GetMapping("/campaigns")
    public List<?> campaigns(@RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate) {
        return service.campaigns(keyword, status, fromDate, toDate);
    }

    @GetMapping("/campaigns/{id}")
    public Map<String, Object> campaignDetail(@PathVariable Long id) {
        return service.campaignDetail(id);
    }
}
