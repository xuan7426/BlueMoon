package com.bluemoon.resident.service;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.apartment.entity.ApartmentStatus;
import com.bluemoon.common.BusinessException;
import com.bluemoon.resident.entity.ApartmentLinkStatus;
import com.bluemoon.resident.entity.ApartmentResident;
import com.bluemoon.resident.entity.Resident;
import com.bluemoon.resident.entity.ResidentStatus;
import com.bluemoon.resident.repository.ApartmentResidentRepository;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
Quản lý quan hệ hộ gia đình - cư dân (bảng cu_dan_can_ho). Chỉ thay đổi liên kết, KHÔNG ghi sổ biến động:
việc ghi lịch sử do ResidentService/ResidentChangeService đảm nhiệm để không phụ thuộc vòng tròn.
 */
@Service
public class ResidentHouseholdService {

    public static final String HEAD_RELATION = "Chủ hộ";

    private final ApartmentResidentRepository linkRepository;

    public ResidentHouseholdService(ApartmentResidentRepository linkRepository) {
        this.linkRepository = linkRepository;
    }

    /** Tạo liên kết cư trú hiện tại. Cư dân phải chưa có liên kết hiện tại. */
    @Transactional
    public ApartmentResident attach(Resident resident, Apartment apartment, String relationToHead,
                                    boolean headOfHousehold, LocalDate startDate) {
        if (startDate.isAfter(LocalDate.now())) {
            throw BusinessException.badRequest("Ngày bắt đầu cư trú không được ở tương lai");
        }
        if (resident.getStatus() == ResidentStatus.INACTIVE) {
            throw BusinessException.conflict("Cư dân đã ngừng quản lý, không thể gắn vào căn hộ");
        }
        if (apartment.getStatus() != ApartmentStatus.ACTIVE) {
            throw BusinessException.conflict("Căn hộ đang ngừng sử dụng");
        }
        Optional<ApartmentResident> current = linkRepository.findCurrentByResidentId(resident.getId());
        if (current.isPresent()) {
            throw BusinessException.conflict("Cư dân đang cư trú tại căn hộ "
                    + current.get().getApartment().getCode() + "; hãy ghi nhận chuyển đi trước");
        }
        if (headOfHousehold && linkRepository.findCurrentHead(apartment.getId()).isPresent()) {
            throw BusinessException.conflict(
                    "Căn hộ đã có chủ hộ; hãy dùng chức năng đổi chủ hộ thay vì gán thêm chủ hộ");
        }

        ApartmentResident link = new ApartmentResident();
        link.setResident(resident);
        link.setApartment(apartment);
        link.setHeadOfHousehold(headOfHousehold);
        link.setRelationToHead(headOfHousehold && isBlank(relationToHead) ? HEAD_RELATION : trimToNull(relationToHead));
        link.setStartDate(startDate);
        link.setStatus(ApartmentLinkStatus.ACTIVE);
        resident.setStatus(ResidentStatus.ACTIVE);
        return linkRepository.save(link);
    }

    /**
     * Kết thúc liên kết hiện tại. expectedApartmentId (nếu khác null) phải trùng căn hộ đang cư trú.
     * Chủ hộ không thể rời đi khi căn hộ còn thành viên khác.
     */
    @Transactional
    public ApartmentResident endCurrentLink(Resident resident, Long expectedApartmentId, LocalDate endDate) {
        ApartmentResident link = linkRepository.findCurrentByResidentId(resident.getId())
                .orElseThrow(() -> BusinessException.badRequest("Cư dân hiện không cư trú tại căn hộ nào"));
        Long apartmentId = link.getApartment().getId();
        if (expectedApartmentId != null && !expectedApartmentId.equals(apartmentId)) {
            throw BusinessException.badRequest("Cư dân không cư trú tại căn hộ này");
        }
        if (endDate.isAfter(LocalDate.now())) {
            throw BusinessException.badRequest("Ngày kết thúc cư trú không được ở tương lai");
        }
        if (endDate.isBefore(link.getStartDate())) {
            throw BusinessException.badRequest("Ngày kết thúc cư trú không được trước ngày bắt đầu");
        }
        if (link.isHeadOfHousehold() && linkRepository.countByApartment_IdAndEndDateIsNull(apartmentId) > 1) {
            throw BusinessException.conflict(
                    "Cư dân là chủ hộ và căn hộ còn thành viên khác; hãy đổi chủ hộ trước");
        }
        link.setEndDate(endDate);
        link.setStatus(ApartmentLinkStatus.ENDED);
        return linkRepository.save(link);
    }

    /**
     * Đặt cư dân làm chủ hộ của căn hộ đang cư trú. Chủ hộ cũ (nếu có) mất cờ chủ hộ;
     * quan hệ của chủ hộ cũ lấy từ formerHeadRelation hoặc để trống.
     */
    @Transactional
    public ApartmentResident setHead(Resident resident, String formerHeadRelation) {
        ApartmentResident target = linkRepository.findCurrentByResidentId(resident.getId())
                .orElseThrow(() -> BusinessException.badRequest("Cư dân hiện không cư trú tại căn hộ nào"));
        if (target.isHeadOfHousehold()) {
            return target;
        }
        if (formerHeadRelation != null && formerHeadRelation.trim().length() > 50) {
            throw BusinessException.badRequest("Quan hệ của chủ hộ cũ tối đa 50 ký tự");
        }
        linkRepository.findCurrentHead(target.getApartment().getId()).ifPresent(old -> {
            old.setHeadOfHousehold(false);
            old.setRelationToHead(trimToNull(formerHeadRelation));
            // flush ngay để chỉ mục duy nhất "một chủ hộ hiện tại" không bị vi phạm khi đặt chủ hộ mới
            linkRepository.saveAndFlush(old);
        });
        target.setHeadOfHousehold(true);
        target.setRelationToHead(HEAD_RELATION);
        return linkRepository.save(target);
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    private static String trimToNull(String s) {
        return isBlank(s) ? null : s.trim();
    }
}
