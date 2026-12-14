
package com.bluemoon.contribution.service;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class ContributionCampaignStatisticsService {

    private final NamedParameterJdbcTemplate jdbc;

    public ContributionCampaignStatisticsService(
            NamedParameterJdbcTemplate jdbc
    ) {
        this.jdbc = jdbc;
    }

    public Map<String, Object> overview(
            String keyword,
            String status,
            LocalDate fromDate,
            LocalDate toDate
    ) {
        List<Map<String, Object>> list =
                programs(keyword, status, fromDate, toDate);

        BigDecimal target = BigDecimal.ZERO;
        BigDecimal received = BigDecimal.ZERO;
        long count = 0;

        for (Map<String, Object> program : list) {
            target = target.add(decimal(program.get("targetAmount")));
            received = received.add(decimal(program.get("receivedAmount")));
            count += number(program.get("contributionCount"));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalPrograms", list.size());
        result.put("totalTargetAmount", target);
        result.put("totalReceivedAmount", received);
        result.put("totalContributionCount", count);

        return result;
    }

    public List<Map<String, Object>> programs(
            String keyword,
            String status,
            LocalDate fromDate,
            LocalDate toDate
    ) {
        validateRange(fromDate, toDate);

        StringBuilder sql = new StringBuilder("""
            SELECT
                c.dot_dong_gop_id,
                c.ma_dot_dong_gop,
                c.ten_dot_dong_gop,
                c.muc_dong_gop_de_xuat,
                c.ngay_bat_dau,
                c.ngay_ket_thuc,
                c.mo_ta,
                c.trang_thai,
                COALESCE(
                    SUM(d.so_tien_dong_gop)
                    FILTER (WHERE d.trang_thai = 'CONFIRMED'),
                    0
                ) AS received_amount,
                COUNT(d.dong_gop_id)
                    FILTER (WHERE d.trang_thai = 'CONFIRMED')
                    AS contribution_count
            FROM dot_dong_gop_tu_nguyen c
            LEFT JOIN dong_gop_tu_nguyen d
                ON d.dot_dong_gop_id = c.dot_dong_gop_id
            WHERE 1 = 1
            """);

        MapSqlParameterSource params = new MapSqlParameterSource();

        if (keyword != null && !keyword.isBlank()) {
            sql.append("""
                AND (
                    LOWER(c.ma_dot_dong_gop) LIKE :keyword
                    OR LOWER(c.ten_dot_dong_gop) LIKE :keyword
                )
                """);
            params.addValue(
                    "keyword",
                    "%" + keyword.trim().toLowerCase() + "%"
            );
        }

        String dbStatus = toDatabaseStatus(status);
        if (dbStatus != null) {
            sql.append(" AND c.trang_thai = :status ");
            params.addValue("status", dbStatus);
        }

        if (fromDate != null) {
            sql.append("""
                AND COALESCE(c.ngay_ket_thuc, c.ngay_bat_dau) >= :fromDate
                """);
            params.addValue("fromDate", fromDate);
        }

        if (toDate != null) {
            sql.append(" AND c.ngay_bat_dau <= :toDate ");
            params.addValue("toDate", toDate);
        }

        sql.append("""
            GROUP BY
                c.dot_dong_gop_id,
                c.ma_dot_dong_gop,
                c.ten_dot_dong_gop,
                c.muc_dong_gop_de_xuat,
                c.ngay_bat_dau,
                c.ngay_ket_thuc,
                c.mo_ta,
                c.trang_thai
            ORDER BY c.ngay_bat_dau DESC, c.dot_dong_gop_id DESC
            """);

        return jdbc.query(sql.toString(), params, (rs, rowNum) -> {
            Map<String, Object> item = new LinkedHashMap<>();

            String code = rs.getString("ma_dot_dong_gop");

            item.put("id", code);
            item.put("code", code);
            item.put("name", rs.getString("ten_dot_dong_gop"));
            item.put("description", rs.getString("mo_ta"));
            item.put("targetAmount", decimal(rs.getObject("muc_dong_gop_de_xuat")));
            item.put("receivedAmount", decimal(rs.getObject("received_amount")));
            item.put("contributionCount", rs.getLong("contribution_count"));
            item.put("startDate", rs.getObject("ngay_bat_dau", LocalDate.class));
            item.put("endDate", rs.getObject("ngay_ket_thuc", LocalDate.class));
            item.put("status", toFrontendStatus(rs.getString("trang_thai")));

            return item;
        });
    }

    public Map<String, Object> detail(String programId) {
        String campaignSql = """
            SELECT
                dot_dong_gop_id,
                ma_dot_dong_gop,
                ten_dot_dong_gop,
                muc_dong_gop_de_xuat,
                ngay_bat_dau,
                ngay_ket_thuc,
                mo_ta,
                trang_thai,
                COALESCE((
                    SELECT SUM(d.so_tien_dong_gop)
                    FROM dong_gop_tu_nguyen d
                    WHERE d.dot_dong_gop_id = c.dot_dong_gop_id
                      AND d.trang_thai = 'CONFIRMED'
                ), 0) AS received_amount,
                (
                    SELECT COUNT(*)
                    FROM dong_gop_tu_nguyen d
                    WHERE d.dot_dong_gop_id = c.dot_dong_gop_id
                      AND d.trang_thai = 'CONFIRMED'
                ) AS contribution_count
            FROM dot_dong_gop_tu_nguyen c
            WHERE c.ma_dot_dong_gop = :programId
               OR CAST(c.dot_dong_gop_id AS VARCHAR) = :programId
            """;

        MapSqlParameterSource params =
                new MapSqlParameterSource("programId", programId);

        List<Map<String, Object>> campaigns =
                jdbc.query(campaignSql, params, (rs, rowNum) -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    String code = rs.getString("ma_dot_dong_gop");

                    item.put("id", code);
                    item.put("code", code);
                    item.put("name", rs.getString("ten_dot_dong_gop"));
                    item.put("description", rs.getString("mo_ta"));
                    item.put("targetAmount", decimal(rs.getObject("muc_dong_gop_de_xuat")));
                    item.put("receivedAmount", decimal(rs.getObject("received_amount")));
                    item.put("contributionCount", rs.getLong("contribution_count"));
                    item.put("startDate", rs.getObject("ngay_bat_dau", LocalDate.class));
                    item.put("endDate", rs.getObject("ngay_ket_thuc", LocalDate.class));
                    item.put("status", toFrontendStatus(rs.getString("trang_thai")));

                    return item;
                });

        if (campaigns.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy chương trình đóng góp"
            );
        }

        String recordsSql = """
            SELECT
                d.dong_gop_id,
                d.ma_dong_gop,
                a.ma_can_ho,
                COALESCE(cd.ho_ten, a.ma_can_ho) AS contributor_name,
                d.so_tien_dong_gop,
                d.ngay_dong_gop,
                d.phuong_thuc,
                ad.ho_ten AS recorded_by
            FROM dong_gop_tu_nguyen d
            JOIN can_ho a
                ON a.can_ho_id = d.can_ho_id
            JOIN tai_khoan_admin ad
                ON ad.admin_id = d.admin_id
            LEFT JOIN cu_dan_can_ho rel
                ON rel.can_ho_id = a.can_ho_id
                AND rel.la_chu_ho = TRUE
                AND rel.ngay_ket_thuc IS NULL
            LEFT JOIN cu_dan cd
                ON cd.cu_dan_id = rel.cu_dan_id
            WHERE d.dot_dong_gop_id = (
                SELECT dot_dong_gop_id
                FROM dot_dong_gop_tu_nguyen
                WHERE ma_dot_dong_gop = :programId
                   OR CAST(dot_dong_gop_id AS VARCHAR) = :programId
                LIMIT 1
            )
            AND d.trang_thai = 'CONFIRMED'
            ORDER BY d.ngay_dong_gop DESC, d.dong_gop_id DESC
            """;

        List<Map<String, Object>> records =
                jdbc.query(recordsSql, params, (rs, rowNum) -> {
                    Map<String, Object> item = new LinkedHashMap<>();

                    item.put("id", rs.getString("ma_dong_gop"));
                    item.put("apartmentCode", rs.getString("ma_can_ho"));
                    item.put("contributorName", rs.getString("contributor_name"));
                    item.put("amount", decimal(rs.getObject("so_tien_dong_gop")));
                    item.put("contributedAt", rs.getTimestamp("ngay_dong_gop"));
                    item.put("method", rs.getString("phuong_thuc"));
                    item.put("recordedBy", rs.getString("recorded_by"));

                    return item;
                });

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("program", campaigns.get(0));
        result.put("records", records);

        return result;
    }

    private String toDatabaseStatus(String status) {
        if (status == null || status.isBlank()) return null;

        return switch (status.trim().toUpperCase()) {
            case "ACTIVE" -> "OPEN";
            case "COMPLETED" -> "CLOSED";
            default -> status.trim().toUpperCase();
        };
    }

    private String toFrontendStatus(String status) {
        return switch (status) {
            case "OPEN" -> "ACTIVE";
            case "CLOSED" -> "COMPLETED";
            default -> status;
        };
    }

    private BigDecimal decimal(Object value) {
        if (value == null) return BigDecimal.ZERO;
        if (value instanceof BigDecimal b) return b;
        if (value instanceof Number n) return new BigDecimal(n.toString());
        return new BigDecimal(value.toString());
    }

    private long number(Object value) {
        return value == null ? 0 : ((Number) value).longValue();
    }

    private void validateRange(LocalDate from, LocalDate to) {
        if (from != null && to != null && to.isBefore(from)) {
            throw new IllegalArgumentException("Khoảng ngày không hợp lệ");
        }
    }
}
