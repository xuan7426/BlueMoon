
package com.bluemoon.statistics.controller;

import com.bluemoon.statistics.service.StatisticsService;
import com.bluemoon.statistics.service.FeeCollectionDashboardService;
import com.bluemoon.contribution.service.ContributionCampaignStatisticsService;
import com.bluemoon.collection.entity.ReceivableStatus;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/statistics")
public class StatisticsController {

    private final StatisticsService service;
    private final FeeCollectionDashboardService feeDashboard;
    private final ContributionCampaignStatisticsService campaignService;

    public StatisticsController(
            StatisticsService service,
            FeeCollectionDashboardService feeDashboard,
            ContributionCampaignStatisticsService campaignService
    ) {
        this.service = service;
        this.feeDashboard = feeDashboard;
        this.campaignService = campaignService;
    }

    // Các API thống kê cũ: giữ tương thích
    @GetMapping("/overview")
    public Object overview(
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fromDate,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate toDate
    ) {
        return service.overview(fromDate, toDate, null, null, null);
    }

    @GetMapping("/fees")
    public Object fees(
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fromDate,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate toDate
    ) {
        return service.byFeeType(fromDate, toDate, null, null, null);
    }

    @GetMapping("/contributions")
    public Object contributions(
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fromDate,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate toDate
    ) {
        return service.contributions(fromDate, toDate);
    }

    // UC34: Thống kê thu phí - tổng quan
    @GetMapping("/fee-collection/overview")
    public Map<String, Object> feeCollectionOverview(
            @RequestParam(required = false) String period,
            @RequestParam(required = false) String categoryType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fromDate,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate toDate
    ) {
        return feeDashboard.overview(
                fromDate, toDate, period, categoryType, status
        );
    }

    // UC34: Thu phí theo kỳ
    @GetMapping("/fee-collection/by-period")
    public List<Map<String, Object>> feeCollectionByPeriod(
            @RequestParam(required = false) String period,
            @RequestParam(required = false) String categoryType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fromDate,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate toDate
    ) {
        return feeDashboard.byPeriod(
                fromDate, toDate, period, categoryType, status
        );
    }

    // UC34: Thu phí theo loại khoản thu
    @GetMapping("/fee-collection/by-type")
    public List<Map<String, Object>> feeCollectionByType(
            @RequestParam(required = false) String period,
            @RequestParam(required = false) String categoryType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fromDate,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate toDate
    ) {
        return feeDashboard.byType(
                fromDate, toDate, period, categoryType, status
        );
    }

    // UC34: Thu phí theo trạng thái
    @GetMapping("/fee-collection/by-status")
    public Map<String, Object> feeCollectionByStatus(
            @RequestParam(required = false) String period,
            @RequestParam(required = false) String categoryType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fromDate,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate toDate
    ) {
        return feeDashboard.byStatus(
                fromDate, toDate, period, categoryType, status
        );
    }

    // UC35: Tổng quan đóng góp tự nguyện
    @GetMapping("/contributions/overview")
    public Map<String, Object> contributionOverview(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fromDate,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate toDate
    ) {
        return campaignService.overview(
                keyword, status, fromDate, toDate
        );
    }

    // UC35: Danh sách chương trình
    @GetMapping("/contributions/programs")
    public List<Map<String, Object>> contributionPrograms(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fromDate,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate toDate
    ) {
        return campaignService.programs(
                keyword, status, fromDate, toDate
        );
    }

    // UC35: Chi tiết chương trình
    @GetMapping("/contributions/programs/{programId}")
    public Map<String, Object> contributionProgramDetail(
            @PathVariable String programId
    ) {
        return campaignService.detail(programId);
    }
}
