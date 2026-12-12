
package com.bluemoon.statistics.service;

import com.bluemoon.contribution.repository.ContributionRepository;
import com.bluemoon.statistics.dto.response.*;
import com.bluemoon.statistics.repository.StatisticsRepository;
import com.bluemoon.collection.entity.ReceivableStatus;
import com.bluemoon.common.BusinessException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StatisticsService {

    private final StatisticsRepository statistics;
    private final ContributionRepository contributions;

    public StatisticsService(
            StatisticsRepository statistics,
            ContributionRepository contributions
    ) {
        this.statistics = statistics;
        this.contributions = contributions;
    }

    @Transactional(readOnly = true)
    public OverviewStatisticsResponse overview(
            LocalDate from,
            LocalDate to,
            String period,
            String category,
            ReceivableStatus status
    ) {
        validateRange(from, to);

        List<Object[]> rows = statistics.overview(
                from,
                to,
                blankToNull(period),
                blankToNull(category),
                status
        );

        Object[] row = rows == null || rows.isEmpty()
                ? new Object[]{
                    BigDecimal.ZERO,
                    BigDecimal.ZERO,
                    0L,
                    0L,
                    0L,
                    0L
                }
                : rows.get(0);

        BigDecimal due = decimal(row[0]);
        BigDecimal collected = decimal(row[1]);

        BigDecimal outstanding = due.subtract(collected)
                .max(BigDecimal.ZERO);

        BigDecimal rate = due.signum() == 0
                ? BigDecimal.ZERO
                : collected.multiply(BigDecimal.valueOf(100))
                    .divide(due, 2, RoundingMode.HALF_UP);

        return new OverviewStatisticsResponse(
                due,
                collected,
                outstanding,
                rate,
                ((Number) row[2]).intValue(),
                ((Number) row[3]).intValue(),
                ((Number) row[4]).intValue(),
                ((Number) row[5]).intValue()
        );
    }

    @Transactional(readOnly = true)
    public List<FeeStatisticsResponse> byFeeType(
            LocalDate from,
            LocalDate to,
            String period,
            String category,
            ReceivableStatus status
    ) {
        validateRange(from, to);

        return statistics.byFeeType(
                from,
                to,
                blankToNull(period),
                blankToNull(category),
                status
        ).stream().map(row -> {

            BigDecimal due = decimal(row[3]);
            BigDecimal collected = decimal(row[4]);

            return new FeeStatisticsResponse(
                    ((Number) row[0]).longValue(),
                    (String) row[1],
                    (String) row[2],
                    true,
                    due,
                    collected,
                    due.subtract(collected).max(BigDecimal.ZERO),
                    ((Number) row[5]).intValue()
            );

        }).toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> byPeriod(
            LocalDate from,
            LocalDate to,
            String period,
            String category,
            ReceivableStatus status
    ) {
        validateRange(from, to);

        return statistics.byPeriod(
                from,
                to,
                blankToNull(period),
                blankToNull(category),
                status
        ).stream()
                .map(row -> Map.<String, Object>of(
                        "period", row[0],
                        "amountDue", decimal(row[1]),
                        "amountPaid", decimal(row[2])
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public ContributionStatisticsResponse contributions(
            LocalDate from,
            LocalDate to
    ) {
        validateRange(from, to);

        // Chuẩn hóa khoảng ngày để PostgreSQL luôn nhận được
        // tham số timestamp có kiểu dữ liệu xác định.
        LocalDateTime fromDate = from == null
                ? LocalDateTime.of(1, 1, 1, 0, 0)
                : from.atStartOfDay();

        LocalDateTime toDate = to == null
                ? LocalDateTime.of(10000, 1, 1, 0, 0)
                : to.plusDays(1).atStartOfDay();

        List<ContributionStatisticsResponse.ApartmentContribution> details =
                contributions.statisticsByApartment(
                        fromDate,
                        toDate
                ).stream()
                .map(row -> new ContributionStatisticsResponse.ApartmentContribution(
                        ((Number) row[0]).longValue(),
                        (String) row[1],
                        decimal(row[2])
                ))
                .toList();

        BigDecimal total = details.stream()
                .map(ContributionStatisticsResponse.ApartmentContribution::totalReceived)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new ContributionStatisticsResponse(
                total,
                details.size(),
                details
        );
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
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

        throw new IllegalStateException(
                "Kiểu dữ liệu tổng hợp thống kê không hợp lệ: "
                        + value.getClass().getName()
        );
    }

    private void validateRange(LocalDate from, LocalDate to) {
        if (from != null && to != null && to.isBefore(from)) {
            throw BusinessException.badRequest(
                    "Khoảng ngày không hợp lệ"
            );
        }
    }
}
