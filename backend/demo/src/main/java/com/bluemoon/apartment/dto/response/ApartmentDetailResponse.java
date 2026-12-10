package com.bluemoon.apartment.dto.response;

import com.bluemoon.apartment.entity.ApartmentStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

/** Chi tiết căn hộ kèm thành viên đang cư trú. Không nhúng lịch sử thanh toán. */
public record ApartmentDetailResponse(
        Long id,
        String code,
        String unitNumber,
        Integer floor,
        BigDecimal area,
        String type,
        ApartmentStatus status,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt,
        long memberCount,
        List<Member> members) {

    public record Member(
            Long residentId,
            String fullName,
            String relationToHead,
            boolean headOfHousehold,
            LocalDate since) {
    }
}
