package com.bluemoon.resident.mapper;

import com.bluemoon.resident.dto.response.ResidentDetailResponse;
import com.bluemoon.resident.dto.response.ResidentResponse;
import com.bluemoon.resident.entity.ApartmentResident;
import com.bluemoon.resident.entity.Resident;
import com.bluemoon.residentrecord.entity.ResidentChange;
import java.util.List;
import org.springframework.stereotype.Component;

// Chuyển Entity sang DTO; không serialize Entity có quan hệ lazy. Gọi bên trong transaction.
@Component
public class ResidentMapper {

    public ResidentResponse toResponse(Resident r, ApartmentResident currentLink) {
        ResidentResponse.CurrentApartment current = currentLink == null ? null
                : new ResidentResponse.CurrentApartment(
                        currentLink.getApartment().getId(), currentLink.getApartment().getCode(),
                        currentLink.getRelationToHead(), currentLink.isHeadOfHousehold(), currentLink.getStartDate());
        return new ResidentResponse(r.getId(), r.getFullName(), r.getDateOfBirth(), r.getGender(),
                maskNationalId(r.getNationalId()), r.getPhone(), r.getEmail(), r.getStatus(), current);
    }

    public ResidentDetailResponse toDetail(Resident r, List<ApartmentResident> history, List<ResidentChange> changes) {
        List<ResidentDetailResponse.ResidenceItem> items = history.stream().map(this::toResidenceItem).toList();
        ResidentDetailResponse.ResidenceItem current = history.stream()
                .filter(ApartmentResident::isCurrent).findFirst().map(this::toResidenceItem).orElse(null);
        List<ResidentDetailResponse.ChangeItem> changeItems = changes.stream()
                .map(c -> new ResidentDetailResponse.ChangeItem(c.getId(), c.getApartment().getId(),
                        c.getApartment().getCode(), c.getType(), c.getOccurredOn(), c.getRelatedInfo(), c.getReason()))
                .toList();
        return new ResidentDetailResponse(r.getId(), r.getFullName(), r.getDateOfBirth(), r.getGender(),
                r.getNationalId(), r.getPhone(), r.getEmail(), r.getContactAddress(), r.getStatus(),
                r.getCreatedAt(), r.getUpdatedAt(), current, items, changeItems);
    }

    private ResidentDetailResponse.ResidenceItem toResidenceItem(ApartmentResident l) {
        return new ResidentDetailResponse.ResidenceItem(l.getApartment().getId(), l.getApartment().getCode(),
                l.getRelationToHead(), l.isHeadOfHousehold(), l.getStartDate(), l.getEndDate());
    }

    // "************1234": chỉ giữ 4 ký tự cuối
    public static String maskNationalId(String nationalId) {
        if (nationalId == null || nationalId.isBlank()) {
            return null;
        }
        if (nationalId.length() <= 4) {
            return "****";
        }
        return "*".repeat(nationalId.length() - 4) + nationalId.substring(nationalId.length() - 4);
    }
}
