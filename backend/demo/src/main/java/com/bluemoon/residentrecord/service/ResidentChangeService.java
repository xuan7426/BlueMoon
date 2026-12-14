package com.bluemoon.residentrecord.service;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.apartment.repository.ApartmentRepository;
import com.bluemoon.common.BusinessException;
import com.bluemoon.common.NotFoundException;
import com.bluemoon.common.PageResponse;
import com.bluemoon.common.Paging;
import com.bluemoon.resident.entity.Resident;
import com.bluemoon.resident.entity.ResidentStatus;
import com.bluemoon.resident.repository.ResidentRepository;
import com.bluemoon.resident.service.ResidentHouseholdService;
import com.bluemoon.residentrecord.dto.request.CreateResidentChangeRequest;
import com.bluemoon.residentrecord.dto.response.ResidentChangeResponse;
import com.bluemoon.residentrecord.entity.ResidentChange;
import com.bluemoon.residentrecord.entity.ResidentChangeType;
import com.bluemoon.residentrecord.repository.ResidentChangeRepository;
import com.bluemoon.residentrecord.specification.ResidentChangeSpecification;
import com.bluemoon.security.CurrentUser;
import java.time.LocalDate;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/*
UC14. Sổ biến động chỉ thêm mới. Mỗi biến động đổi trạng thái cư trú (nếu có) và ghi lịch sử
trong cùng một transaction: lỗi ở bước nào thì cả hai cùng rollback.
*/
@Service
@Transactional(readOnly = true)
public class ResidentChangeService {

    private final ResidentChangeRepository changeRepository;
    private final ResidentRepository residentRepository;
    private final ApartmentRepository apartmentRepository;
    private final ResidentHouseholdService householdService;
    private final CurrentUser currentUser;

    public ResidentChangeService(ResidentChangeRepository changeRepository, ResidentRepository residentRepository,
                                 ApartmentRepository apartmentRepository, ResidentHouseholdService householdService,
                                 CurrentUser currentUser) {
        this.changeRepository = changeRepository;
        this.residentRepository = residentRepository;
        this.apartmentRepository = apartmentRepository;
        this.householdService = householdService;
        this.currentUser = currentUser;
    }

    @Transactional
    public ResidentChangeResponse create(CreateResidentChangeRequest request) {
        Apartment apartment = apartmentRepository.findById(request.apartmentId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy căn hộ với id " + request.apartmentId()));
        Resident resident = null;
        if (request.residentId() != null) {
            resident = residentRepository.findById(request.residentId())
                    .orElseThrow(() -> new NotFoundException("Không tìm thấy cư dân với id " + request.residentId()));
        }

        ResidentChangeType type = request.type();
        switch (type) {
            case TANG_NHAN_KHAU, CHUYEN_DEN -> {
                requireResident(resident, type);
                householdService.attach(resident, apartment, request.relationToHead(),
                        Boolean.TRUE.equals(request.headOfHousehold()), request.occurredOn());
            }
            case GIAM_NHAN_KHAU, CHUYEN_DI -> {
                requireResident(resident, type);
                householdService.endCurrentLink(resident, apartment.getId(), request.occurredOn());
                resident.setStatus(type == ResidentChangeType.CHUYEN_DI
                        ? ResidentStatus.MOVED_OUT : ResidentStatus.INACTIVE);
                residentRepository.save(resident);
            }
            case THAY_DOI_THONG_TIN -> {
                if (request.relatedInfo() == null || request.relatedInfo().isBlank()) {
                    throw BusinessException.badRequest("Cần mô tả nội dung thay đổi thông tin");
                }
            }
        }
        return toResponse(record(resident, apartment, type, request.occurredOn(),
                trimToNull(request.relatedInfo()), trimToNull(request.reason())));
    }

    /** Ghi một dòng sổ biến động. Dùng chung cho ResidentService (tạo/gán/xóa cư dân). */
    @Transactional
    public ResidentChange record(Resident resident, Apartment apartment, ResidentChangeType type,
                                 LocalDate occurredOn, String relatedInfo, String reason) {
        ResidentChange change = new ResidentChange();
        change.setResident(resident);
        change.setApartment(apartment);
        change.setAdminId(currentUser.adminId());
        change.setType(type);
        change.setOccurredOn(occurredOn);
        change.setRelatedInfo(relatedInfo);
        change.setReason(reason);
        return changeRepository.save(change);
    }

    public ResidentChangeResponse get(Long id) {
        return toResponse(changeRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy biến động nhân khẩu với id " + id)));
    }

    public PageResponse<ResidentChangeResponse> search(Long residentId, Long apartmentId, ResidentChangeType type,
                                                       LocalDate from, LocalDate to, int page, int size) {
        if (from != null && to != null && to.isBefore(from)) {
            throw BusinessException.badRequest("Khoảng thời gian không hợp lệ: 'to' trước 'from'");
        }
        return PageResponse.from(
                changeRepository.findAll(ResidentChangeSpecification.search(residentId, apartmentId, type, from, to),
                        Paging.of(page, size, Sort.by(Sort.Order.desc("occurredOn"), Sort.Order.desc("id")))),
                this::toResponse);
    }

    private ResidentChangeResponse toResponse(ResidentChange c) {
        Resident r = c.getResident();
        return new ResidentChangeResponse(c.getId(),
                r == null ? null : r.getId(), r == null ? null : r.getFullName(),
                c.getApartment().getId(), c.getApartment().getCode(),
                c.getType(), c.getOccurredOn(), c.getRelatedInfo(), c.getReason(),
                c.getAdminId(), c.getCreatedAt());
    }

    private static void requireResident(Resident resident, ResidentChangeType type) {
        if (resident == null) {
            throw BusinessException.badRequest("Loại biến động " + type + " yêu cầu chọn cư dân");
        }
    }

    private static String trimToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
