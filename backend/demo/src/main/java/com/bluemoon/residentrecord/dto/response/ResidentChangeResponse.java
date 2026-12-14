package com.bluemoon.residentrecord.dto.response;

import com.bluemoon.residentrecord.entity.ResidentChangeType;
import java.time.LocalDate;
import java.time.OffsetDateTime;

public record ResidentChangeResponse(
        Long id,
        Long residentId,
        String residentName,
        Long apartmentId,
        String apartmentCode,
        ResidentChangeType type,
        LocalDate occurredOn,
        String relatedInfo,
        String reason,
        Long recordedByAdminId,
        OffsetDateTime createdAt) {
}
