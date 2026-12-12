
package com.bluemoon.statistics.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class FeeCollectionDashboardService {

    private final NamedParameterJdbcTemplate jdbc;

    public FeeCollectionDashboardService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private record Filters(
            LocalDate fromDate,
            LocalDate toDate,
            String period,
            String category,
            String status
    ) {}

    private MapSqlParameterSource parameters(Filters f) {
        return new MapSqlParameterSource()
                .addValue("fromDate", f.fromDate())
                .addValue("toDate", f.toDate())
                .addValue("period", f.period())
                .addValue("category", f.category())
                .addValue("status", f.status());
    }

    private String where(Filters f) {
        StringBuilder sql = new StringBuilder("""
            WHERE r.trang_thai <> 'CANCELLED'
              AND r.bat_buoc_snapshot = TRUE
            """);

        if (f.fromDate() != null) {
            sql.append(" AND p.tu_ngay >= :fromDate ");
        }
        if (f.toDate() != null) {
            sql.append(" AND p.tu_ngay <= :toDate ");
        }
        if (f.period() != null) {
            sql.append("""
                AND (p.ma_ky_thu = :period OR p.ten_ky_thu = :period)
                """);
        }
        if (f.category() != null) {
            sql.append(" AND ft.nhom_khoan_thu = :category ");
        }
        if (f.status() != null) {
            sql.append(" AND r.trang_thai = :status ");
        }

        return sql.toString();
    }

    private Filters filters(
            LocalDate from,
            LocalDate to,
            String period,
            String category,
            String status
    ) {
        if (from != null && to != null && to.isBefore(from)) {
            throw new IllegalArgumentException("Khoảng ngày không hợp lệ");
        }

        return new Filters(
                from,
                to,
                clean(period),
                clean(category),
                clean(status)
        );
    }

    public Map<String, Object> overview(
            LocalDate from,
            LocalDate to,
            String period,
            String category,
            String status
    ) {
        Filters f = filters(from, to, period, category, status);

        String sql = """
            WITH filtered AS (
                SELECT
                    r.can_ho_id,
                    r.so_tien_phai_thu AS due,
                    r.so_tien_da_thu AS paid,
                    r.trang_thai
                FROM khoan_phai_thu r
                JOIN ky_thu p ON p.ky_thu_id = r.ky_thu_id
                JOIN loai_khoan_thu ft
                    ON ft.loai_khoan_thu_id = r.loai_khoan_thu_id
            """ + where(f) + """
            ),
            apartment_summary AS (
                SELECT
                    can_ho_id,
                    SUM(due) AS due,
                    SUM(paid) AS paid
                FROM filtered
                GROUP BY can_ho_id
            )
            SELECT
                COALESCE(SUM(due), 0) AS total_due,
                COALESCE(SUM(paid), 0) AS total_paid,
                COUNT(*) AS total_count,
                COUNT(*) FILTER (WHERE trang_thai = 'PAID') AS paid_count,
                COUNT(*) FILTER (WHERE trang_thai = 'PARTIALLY_PAID') AS partial_count,
                COUNT(*) FILTER (WHERE trang_thai = 'UNPAID') AS unpaid_count,
                (SELECT COUNT(*) FROM apartment_summary
                    WHERE paid >= due) AS completed_apartments,
                (SELECT COUNT(*) FROM apartment_summary
                    WHERE paid < due) AS indebted_apartments
            FROM filtered
            """;

        Map<String, Object> row = jdbc.queryForMap(sql, parameters(f));

        BigDecimal due = decimal(row.get("total_due"));
        BigDecimal paid = decimal(row.get("total_paid"));
        BigDecimal remaining = due.subtract(paid).max(BigDecimal.ZERO);

        BigDecimal rate = due.signum() == 0
                ? BigDecimal.ZERO
                : paid.multiply(BigDecimal.valueOf(100))
                    .divide(due, 1, RoundingMode.HALF_UP);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalAmountDue", due);
        result.put("totalAmountPaid", paid);
        result.put("totalRemainingAmount", remaining);
        result.put("collectionRate", rate);
        result.put("completedApartments", number(row.get("completed_apartments")));
        result.put("indebtedApartments", number(row.get("indebted_apartments")));

        return result;
    }

    public List<Map<String, Object>> byPeriod(
            LocalDate from,
            LocalDate to,
            String period,
            String category,
            String status
    ) {
        Filters f = filters(from, to, period, category, status);

        String sql = """
            SELECT
                p.ma_ky_thu AS period,
                SUM(r.so_tien_phai_thu) AS amount_due,
                SUM(r.so_tien_da_thu) AS amount_paid
            FROM khoan_phai_thu r
            JOIN ky_thu p ON p.ky_thu_id = r.ky_thu_id
            JOIN loai_khoan_thu ft
                ON ft.loai_khoan_thu_id = r.loai_khoan_thu_id
            """ + where(f) + """
            GROUP BY p.ky_thu_id, p.ma_ky_thu, p.tu_ngay
            ORDER BY p.tu_ngay
            """;

        return jdbc.queryForList(sql, parameters(f)).stream().map(row -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("period", row.get("period"));
            item.put("amountDue", decimal(row.get("amount_due")));
            item.put("amountPaid", decimal(row.get("amount_paid")));
            return item;
        }).toList();
    }

    public List<Map<String, Object>> byType(
            LocalDate from,
            LocalDate to,
            String period,
            String category,
            String status
    ) {
        Filters f = filters(from, to, period, category, status);

        String sql = """
            SELECT
                ft.ten_khoan_thu AS name,
                COUNT(*) AS item_count,
                SUM(r.so_tien_phai_thu) AS due,
                SUM(r.so_tien_da_thu) AS paid
            FROM khoan_phai_thu r
            JOIN ky_thu p ON p.ky_thu_id = r.ky_thu_id
            JOIN loai_khoan_thu ft
                ON ft.loai_khoan_thu_id = r.loai_khoan_thu_id
            """ + where(f) + """
            GROUP BY ft.loai_khoan_thu_id, ft.ten_khoan_thu
            ORDER BY ft.ten_khoan_thu
            """;

        return jdbc.queryForList(sql, parameters(f)).stream().map(row -> {
            BigDecimal due = decimal(row.get("due"));
            BigDecimal paid = decimal(row.get("paid"));

            BigDecimal rate = due.signum() == 0
                    ? BigDecimal.ZERO
                    : paid.multiply(BigDecimal.valueOf(100))
                        .divide(due, 1, RoundingMode.HALF_UP);

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("name", row.get("name"));
            item.put("count", number(row.get("item_count")));
            item.put("due", due);
            item.put("paid", paid);
            item.put("remaining", due.subtract(paid).max(BigDecimal.ZERO));
            item.put("rate", rate);
            return item;
        }).toList();
    }

    public Map<String, Object> byStatus(
            LocalDate from,
            LocalDate to,
            String period,
            String category,
            String status
    ) {
        Filters f = filters(from, to, period, category, status);

        String sql = """
            SELECT
                COUNT(*) AS total,
                COUNT(*) FILTER (WHERE r.trang_thai = 'PAID') AS paid,
                COUNT(*) FILTER (WHERE r.trang_thai = 'PARTIALLY_PAID') AS partial,
                COUNT(*) FILTER (WHERE r.trang_thai = 'UNPAID') AS unpaid
            FROM khoan_phai_thu r
            JOIN ky_thu p ON p.ky_thu_id = r.ky_thu_id
            JOIN loai_khoan_thu ft
                ON ft.loai_khoan_thu_id = r.loai_khoan_thu_id
            """ + where(f);

        Map<String, Object> row = jdbc.queryForMap(sql, parameters(f));

        long total = number(row.get("total"));
        long paid = number(row.get("paid"));
        long partial = number(row.get("partial"));
        long unpaid = number(row.get("unpaid"));

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("total", total);
        result.put("paid", paid);
        result.put("partiallyPaid", partial);
        result.put("unpaid", unpaid);
        result.put("paidPercent", percent(paid, total));
        result.put("partiallyPaidPercent", percent(partial, total));
        result.put("unpaidPercent", percent(unpaid, total));

        return result;
    }

    private BigDecimal percent(long value, long total) {
        if (total == 0) return BigDecimal.ZERO;
        return BigDecimal.valueOf(value * 100.0 / total)
                .setScale(1, RoundingMode.HALF_UP);
    }

    private BigDecimal decimal(Object value) {
        if (value == null) return BigDecimal.ZERO;
        if (value instanceof BigDecimal b) return b;
        return new BigDecimal(value.toString());
    }

    private long number(Object value) {
        return value == null ? 0 : ((Number) value).longValue();
    }

    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
