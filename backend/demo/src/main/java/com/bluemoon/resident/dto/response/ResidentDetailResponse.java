package com.bluemoon.resident.dto.response;

import com.bluemoon.resident.entity.Gender;
import com.bluemoon.resident.entity.ResidentStatus;
import com.bluemoon.residentrecord.entity.ResidentChangeType;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

// Chi tiết cư dân (UC13): thông tin đầy đủ, cư trú hiện tại, lịch sử cư trú và biến động gần đây.
public record ResidentDetailResponse(
        Long id,
        String fullName,
        LocalDate dateOfBirth,
        Gender gender,
        String nationalId,
        String phone,
        String email,
        String contactAddress,
        ResidentStatus status,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt,
        ResidenceItem currentResidence,
        List<ResidenceItem> residenceHistory,
        List<ChangeItem> recentChanges) {

    public record ResidenceItem(
            Long apartmentId,
            String apartmentCode,
            String relationToHead,
            boolean headOfHousehold,
            LocalDate startDate,
            LocalDate endDate) {
    }

    public record ChangeItem(
            Long id,
            Long apartmentId,
            String apartmentCode,
            ResidentChangeType type,
            LocalDate occurredOn,
            String relatedInfo,
            String reason) {
    }
}
