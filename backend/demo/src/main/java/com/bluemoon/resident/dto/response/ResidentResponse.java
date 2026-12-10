package com.bluemoon.resident.dto.response;

import com.bluemoon.resident.entity.Gender;
import com.bluemoon.resident.entity.ResidentStatus;
import java.time.LocalDate;

// Dòng trong danh sách cư dân. CCCD được che, chỉ lộ 4 số cuối.
public record ResidentResponse(
        Long id,
        String fullName,
        LocalDate dateOfBirth,
        Gender gender,
        String nationalIdMasked,
        String phone,
        String email,
        ResidentStatus status,
        CurrentApartment currentApartment) {

    public record CurrentApartment(
            Long apartmentId,
            String apartmentCode,
            String relationToHead,
            boolean headOfHousehold,
            LocalDate since) {
    }
}
