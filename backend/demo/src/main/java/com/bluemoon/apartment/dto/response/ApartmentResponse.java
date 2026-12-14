package com.bluemoon.apartment.dto.response;

import com.bluemoon.apartment.entity.ApartmentStatus;
import java.math.BigDecimal;

/** Dòng trong danh sách căn hộ. */
public record ApartmentResponse(
        Long id,
        String code,
        String unitNumber,
        Integer floor,
        BigDecimal area,
        String type,
        ApartmentStatus status,
        Head head,
        long memberCount) {

    public record Head(Long residentId, String fullName) {
    }
}
