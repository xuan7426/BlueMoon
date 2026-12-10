package com.bluemoon.residenceregistration.dto.response;

import com.bluemoon.residenceregistration.entity.ResidenceRecordStatus;
import com.bluemoon.residenceregistration.entity.ResidenceType;
import java.time.LocalDate;
import java.time.OffsetDateTime;

// expired = hồ sơ còn ACTIVE nhưng ngày kết thúc dự kiến đã qua.
// currentApartmentCode là căn hộ cư dân đang cư trú, có thể rỗng.
public record ResidenceRecordResponse(
        Long id,
        Long residentId,
        String residentName,
        String currentApartmentCode,
        ResidenceType type,
        LocalDate startDate,
        LocalDate endDate,
        String address,
        String reason,
        ResidenceRecordStatus status,
        boolean expired,
        Long recordedByAdminId,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt) {
}
