package com.bluemoon.common;

import java.util.Locale;

/** Tiện ích dựng điều kiện LIKE an toàn cho Specification (escape % _ \). */
public final class SpecUtils {

    /** Ký tự escape truyền vào CriteriaBuilder.like(expr, pattern, escapeChar). */
    public static final char ESCAPE = '\\';

    private SpecUtils() {
    }

    public static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    /** Chuỗi chứa (không phân biệt hoa thường): "%giá trị%". Dùng cùng cb.lower(...). */
    public static String contains(String value) {
        String escaped = value.trim().toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
