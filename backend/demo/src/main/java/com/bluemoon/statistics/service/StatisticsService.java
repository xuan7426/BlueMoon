package com.bluemoon.statistics.service;

import com.bluemoon.contribution.repository.ContributionRepository;
import com.bluemoon.statistics.dto.response.*;
import com.bluemoon.statistics.repository.StatisticsRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StatisticsService {
    private final StatisticsRepository statistics;
    private final ContributionRepository contributions;

    public StatisticsService(StatisticsRepository statistics, ContributionRepository contributions) {
        this.statistics = statistics;
        this.contributions = contributions;
    }

    @Transactional(readOnly = true)
    public OverviewStatisticsResponse overview(LocalDate from, LocalDate to) {
        validateRange(from, to);
        Object[] row = statistics.overview(from, to);
        BigDecimal due = decimal(row[0]);
        BigDecimal collected = decimal(row[1]);
        BigDecimal outstanding = due.subtract(collected).max(BigDecimal.ZERO);
        BigDecimal rate = due.signum() == 0 ? BigDecimal.ZERO
                : collected.multiply(BigDecimal.valueOf(100)).divide(due, 2, RoundingMode.HALF_UP);
        return new OverviewStatisticsResponse(due, collected, outstanding, rate,
                ((Number) row[2]).intValue(), ((Number) row[3]).intValue(),
                ((Number) row[4]).intValue(), ((Number) row[5]).intValue());
    }

    @Transactional(readOnly = true)
    public List<FeeStatisticsResponse> byFeeType(LocalDate from, LocalDate to) {
        validateRange(from, to);
        return statistics.byFeeType(from, to).stream().map(row -> {
            BigDecimal due = decimal(row[3]);
            BigDecimal collected = decimal(row[4]);
            return new FeeStatisticsResponse(((Number) row[0]).longValue(), (String) row[1],
                    (String) row[2], true, due, collected,
                    due.subtract(collected).max(BigDecimal.ZERO), ((Number) row[5]).intValue());
        }).toList();
    }

    @Transactional(readOnly = true)
    public ContributionStatisticsResponse contributions(LocalDate from, LocalDate to) {
        validateRange(from, to);
        List<ContributionStatisticsResponse.ApartmentContribution> details =
                contributions.statisticsByApartment(from, to).stream()
                        .map(row -> new ContributionStatisticsResponse.ApartmentContribution(
                                ((Number) row[0]).longValue(), (String) row[1], decimal(row[2])))
                        .toList();
        BigDecimal total = details.stream()
                .map(ContributionStatisticsResponse.ApartmentContribution::totalReceived)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new ContributionStatisticsResponse(total, details.size(), details);
    }

    private BigDecimal decimal(Object value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }
        if (value instanceof BigDecimal amount) {
            return amount;
        }
        if (value instanceof Number number) {
            return new BigDecimal(number.toString());
        }
        throw new IllegalStateException("Kiểu dữ liệu tổng hợp thống kê không hợp lệ: "
                + value.getClass().getName());
    }

    private void validateRange(LocalDate from, LocalDate to) {
        if (from != null && to != null && to.isBefore(from)) {
            throw com.bluemoon.common.BusinessException.badRequest("Khoảng ngày không hợp lệ");
        }
    }
}
