
package com.bluemoon.search.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Supplier;

@Service
public class SearchService {

    private static final int MAX_RESULTS = 50;
    private static final Logger log = LoggerFactory.getLogger(SearchService.class);

    private final NamedParameterJdbcTemplate jdbc;

    public SearchService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Map<String, Object> search(
            String keyword,
            String categories
    ) {
        String q = keyword == null ? "" : keyword.trim();

        Set<String> selected = new HashSet<>();

        if (categories == null || categories.isBlank()) {
            selected.addAll(List.of(
                    "APARTMENTS", "RESIDENTS", "FEES",
                    "PAYMENTS", "VEHICLES", "SERVICE_FEES"
            ));
        } else {
            Arrays.stream(categories.split(","))
                    .map(String::trim)
                    .map(s -> s.toUpperCase(Locale.ROOT))
                    .filter(s -> !s.isBlank())
                    .forEach(selected::add);
        }

        Map<String, Object> result = new LinkedHashMap<>();

        // Mỗi nhóm dữ liệu được truy vấn độc lập. Nếu một nhóm gặp lỗi SQL/schema,
        // chỉ nhóm đó trả danh sách rỗng; các nhóm còn lại vẫn hiển thị bình thường.
        result.put("apartments", selected.contains("APARTMENTS")
                ? searchSafely("apartments", () -> searchApartments(q)) : List.of());

        result.put("residents", selected.contains("RESIDENTS")
                ? searchSafely("residents", () -> searchResidents(q)) : List.of());

        result.put("fees", selected.contains("FEES")
                ? searchSafely("fees", () -> searchFees(q)) : List.of());

        result.put("payments", selected.contains("PAYMENTS")
                ? searchSafely("payments", () -> searchPayments(q)) : List.of());

        // Chưa triển khai bảng/nghiệp vụ tương ứng: giữ danh sách rỗng để
        // Frontend tự ẩn nhóm không có dữ liệu.
        result.put("vehicles", List.of());
        result.put("serviceFees", List.of());

        return result;
    }


    private List<Map<String, Object>> searchSafely(
            String category,
            Supplier<List<Map<String, Object>>> search
    ) {
        try {
            return search.get();
        } catch (RuntimeException ex) {
            // Một nhóm tra cứu lỗi không được làm hỏng các nhóm còn lại.
            // Không dùng chung transaction cho toàn bộ global search.
            log.warn("Global search skipped category '{}' because its query failed.",
                    category, ex);
            return List.of();
        }
    }

    private MapSqlParameterSource searchParams(String keyword) {
        return new MapSqlParameterSource()
                .addValue(
                        "keyword",
                        keyword.isBlank()
                                ? null
                                : "%" + keyword.toLowerCase(Locale.ROOT) + "%"
                );
    }

    private String searchCondition(
            String keyword,
            String expression
    ) {
        if (keyword.isBlank()) {
            return "";
        }

        return " AND LOWER(COALESCE(" + expression + ", '')) LIKE :keyword ";
    }

    private List<Map<String, Object>> searchApartments(String keyword) {
        String sql = """
            SELECT
                a.can_ho_id AS id,
                a.ma_can_ho AS code,
                COALESCE(cd.ho_ten, '') AS owner_name,
                a.tang_can_ho AS floor,
                a.dien_tich AS area,
                a.loai_can_ho AS type,
                a.trang_thai_su_dung AS status
            FROM can_ho a
            LEFT JOIN cu_dan_can_ho rel
                ON rel.can_ho_id = a.can_ho_id
                AND rel.la_chu_ho = TRUE
                AND rel.ngay_ket_thuc IS NULL
            LEFT JOIN cu_dan cd
                ON cd.cu_dan_id = rel.cu_dan_id
            WHERE 1 = 1
            """ + searchCondition(keyword,
                "CONCAT_WS(' ', a.ma_can_ho, a.so_can_ho, cd.ho_ten, a.loai_can_ho)")
                + """
            ORDER BY a.ma_can_ho
            LIMIT
            """ + MAX_RESULTS;

        return jdbc.query(sql, searchParams(keyword), (rs, i) -> item(
                "id", rs.getLong("id"),
                "code", rs.getString("code"),
                "ownerName", rs.getString("owner_name"),
                "floor", rs.getInt("floor"),
                "area", rs.getBigDecimal("area"),
                "type", rs.getString("type"),
                "status", rs.getString("status")
        ));
    }

    private List<Map<String, Object>> searchResidents(String keyword) {
        String sql = """
            SELECT DISTINCT
                r.cu_dan_id AS id,
                r.ho_ten AS full_name,
                CASE
                    WHEN rel.la_chu_ho = TRUE THEN 'Chủ hộ'
                    ELSE COALESCE(rel.quan_he_chu_ho, '')
                END AS relationship,
                r.so_dien_thoai AS phone,
                r.so_cccd AS cccd,
                a.ma_can_ho AS apartment_code
            FROM cu_dan r
            LEFT JOIN cu_dan_can_ho rel
                ON rel.cu_dan_id = r.cu_dan_id
                AND rel.ngay_ket_thuc IS NULL
            LEFT JOIN can_ho a
                ON a.can_ho_id = rel.can_ho_id
            WHERE 1 = 1
            """ + searchCondition(keyword,
                "CONCAT_WS(' ', r.ho_ten, r.so_dien_thoai, r.so_cccd, a.ma_can_ho)")
                + """
            ORDER BY r.ho_ten
            LIMIT
            """ + MAX_RESULTS;

        return jdbc.query(sql, searchParams(keyword), (rs, i) -> item(
                "id", rs.getLong("id"),
                "fullName", rs.getString("full_name"),
                "relationship", rs.getString("relationship"),
                "phone", rs.getString("phone"),
                "cccd", rs.getString("cccd"),
                "apartmentCode", rs.getString("apartment_code")
        ));
    }

    private List<Map<String, Object>> searchFees(String keyword) {
        String sql = """
            SELECT
                ft.loai_khoan_thu_id AS id,
                ft.ma_khoan_thu AS code,
                ft.ten_khoan_thu AS name,
                ft.nhom_khoan_thu AS category,
                ft.don_vi_tinh AS unit,
                ft.trang_thai AS status,
                COALESCE((
                    SELECT price.don_gia
                    FROM bang_don_gia price
                    WHERE price.loai_khoan_thu_id = ft.loai_khoan_thu_id
                      AND price.tu_ngay <= CURRENT_DATE
                      AND (
                          price.den_ngay IS NULL
                          OR price.den_ngay >= CURRENT_DATE
                      )
                    ORDER BY price.tu_ngay DESC
                    LIMIT 1
                ), 0) AS unit_price
            FROM loai_khoan_thu ft
            WHERE 1 = 1
            """ + searchCondition(keyword,
                "CONCAT_WS(' ', ft.ma_khoan_thu, ft.ten_khoan_thu, ft.nhom_khoan_thu)")
                + """
            ORDER BY ft.ten_khoan_thu
            LIMIT
            """ + MAX_RESULTS;

        return jdbc.query(sql, searchParams(keyword), (rs, i) -> item(
                "id", rs.getString("code"),
                "name", rs.getString("name"),
                "unitPrice", rs.getBigDecimal("unit_price"),
                "unit", rs.getString("unit"),
                "status", rs.getString("status"),
                "category", rs.getString("category")
        ));
    }

    private List<Map<String, Object>> searchPayments(String keyword) {
        String sql = """
            SELECT
                p.giao_dich_id AS id,
                p.ma_giao_dich AS payment_code,
                receipt.ma_phieu_thu AS receipt_code,
                a.ma_can_ho AS apartment_code,
                ft.ten_khoan_thu AS fee_name,
                p.ngay_thanh_toan AS payment_date,
                p.so_tien_thanh_toan AS amount_received,
                p.trang_thai AS status
            FROM giao_dich_thanh_toan p
            JOIN khoan_phai_thu r
                ON r.khoan_phai_thu_id = p.khoan_phai_thu_id
            JOIN can_ho a
                ON a.can_ho_id = r.can_ho_id
            JOIN loai_khoan_thu ft
                ON ft.loai_khoan_thu_id = r.loai_khoan_thu_id
            LEFT JOIN phieu_thu receipt
                ON receipt.giao_dich_id = p.giao_dich_id
                AND receipt.trang_thai = 'ISSUED'
            WHERE 1 = 1
            """ + searchCondition(keyword,
                "CONCAT_WS(' ', p.ma_giao_dich, receipt.ma_phieu_thu, a.ma_can_ho, ft.ten_khoan_thu)")
                + """
            ORDER BY p.ngay_thanh_toan DESC, p.giao_dich_id DESC
            LIMIT
            """ + MAX_RESULTS;

        return jdbc.query(sql, searchParams(keyword), (rs, i) -> item(
                "id", rs.getLong("id"),
                "paymentCode", rs.getString("payment_code"),
                "receiptCode", rs.getString("receipt_code"),
                "apartmentCode", rs.getString("apartment_code"),
                "feeName", rs.getString("fee_name"),
                "paymentDate", rs.getTimestamp("payment_date"),
                "amountReceived", rs.getBigDecimal("amount_received"),
                "status", rs.getString("status")
        ));
    }

    private Map<String, Object> item(Object... pairs) {
        Map<String, Object> result = new LinkedHashMap<>();

        for (int i = 0; i < pairs.length; i += 2) {
            result.put(String.valueOf(pairs[i]), pairs[i + 1]);
        }

        return result;
    }
}
