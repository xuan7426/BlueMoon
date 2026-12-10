package com.bluemoon.resident.service;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.apartment.service.ApartmentService;
import com.bluemoon.common.BusinessException;
import com.bluemoon.common.NotFoundException;
import com.bluemoon.common.PageResponse;
import com.bluemoon.common.Paging;
import com.bluemoon.dto.common.MessageResponse;
import com.bluemoon.resident.dto.request.AssignResidentToApartmentRequest;
import com.bluemoon.resident.dto.request.CreateResidentRequest;
import com.bluemoon.resident.dto.request.UpdateResidentRequest;
import com.bluemoon.resident.dto.response.ResidentDetailResponse;
import com.bluemoon.resident.dto.response.ResidentResponse;
import com.bluemoon.resident.entity.ApartmentResident;
import com.bluemoon.resident.entity.Resident;
import com.bluemoon.resident.entity.ResidentStatus;
import com.bluemoon.resident.mapper.ResidentMapper;
import com.bluemoon.resident.repository.ApartmentResidentRepository;
import com.bluemoon.resident.repository.ResidentRepository;
import com.bluemoon.resident.specification.ResidentSpecification;
import com.bluemoon.residenceregistration.repository.ResidenceRecordRepository;
import com.bluemoon.residentrecord.entity.ResidentChangeType;
import com.bluemoon.residentrecord.repository.ResidentChangeRepository;
import com.bluemoon.residentrecord.service.ResidentChangeService;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// UC10–UC13 và UC28. CCCD là dữ liệu cá nhân: danh sách chỉ trả bản che, không ghi log giá trị CCCD
@Service
@Transactional(readOnly = true)
public class ResidentService {

    private final ResidentRepository residentRepository;
    private final ApartmentResidentRepository linkRepository;
    private final ResidentChangeRepository changeRepository;
    private final ResidenceRecordRepository residenceRecordRepository;
    private final ApartmentService apartmentService;
    private final ResidentHouseholdService householdService;
    private final ResidentChangeService changeService;
    private final ResidentMapper mapper;

    public ResidentService(ResidentRepository residentRepository, ApartmentResidentRepository linkRepository,
                           ResidentChangeRepository changeRepository,
                           ResidenceRecordRepository residenceRecordRepository, ApartmentService apartmentService,
                           ResidentHouseholdService householdService, ResidentChangeService changeService,
                           ResidentMapper mapper) {
        this.residentRepository = residentRepository;
        this.linkRepository = linkRepository;
        this.changeRepository = changeRepository;
        this.residenceRecordRepository = residenceRecordRepository;
        this.apartmentService = apartmentService;
        this.householdService = householdService;
        this.changeService = changeService;
        this.mapper = mapper;
    }

    @Transactional
    public ResidentDetailResponse create(CreateResidentRequest request) {
        String nationalId = trimToNull(request.nationalId());
        if (nationalId != null && residentRepository.existsByNationalId(nationalId)) {
            throw BusinessException.conflict("CCCD đã tồn tại trong hệ thống");
        }
        Resident resident = new Resident();
        resident.setFullName(request.fullName().trim());
        resident.setDateOfBirth(request.dateOfBirth());
        resident.setGender(request.gender());
        resident.setNationalId(nationalId);
        resident.setPhone(trimToNull(request.phone()));
        resident.setEmail(trimToNull(request.email()));
        resident.setContactAddress(trimToNull(request.contactAddress()));
        resident = residentRepository.save(resident);

        if (request.apartment() != null) {
            linkAndLog(resident, request.apartment(), ResidentChangeType.TANG_NHAN_KHAU);
        }
        return toDetail(resident);
    }

    @Transactional
    public ResidentDetailResponse update(Long id, UpdateResidentRequest request) {
        Resident resident = getEntity(id);
        if (resident.getStatus() == ResidentStatus.INACTIVE) {
            throw BusinessException.conflict("Cư dân đã ngừng quản lý, không thể chỉnh sửa");
        }
        String nationalId = trimToNull(request.nationalId());
        if (nationalId != null && residentRepository.existsByNationalIdAndIdNot(nationalId, id)) {
            throw BusinessException.conflict("CCCD đã tồn tại trong hệ thống");
        }
        resident.setFullName(request.fullName().trim());
        resident.setDateOfBirth(request.dateOfBirth());
        resident.setGender(request.gender());
        resident.setNationalId(nationalId);
        resident.setPhone(trimToNull(request.phone()));
        resident.setEmail(trimToNull(request.email()));
        resident.setContactAddress(trimToNull(request.contactAddress()));
        return toDetail(residentRepository.save(resident));
    }

    /**
     * UC12. Chưa có dữ liệu liên quan: xóa vật lý. Đã có lịch sử: xóa mềm (INACTIVE), kết thúc cư trú
     * hiện tại và ghi GIAM_NHAN_KHAU. Chủ hộ còn thành viên khác thì phải đổi chủ hộ trước.
     */
    @Transactional
    public MessageResponse delete(Long id) {
        Resident resident = getEntity(id);
        boolean hasHistory = linkRepository.existsByResident_Id(id)
                || changeRepository.existsByResident_Id(id)
                || residenceRecordRepository.existsByResident_Id(id);
        if (!hasHistory) {
            residentRepository.delete(resident);
            residentRepository.flush();
            return new MessageResponse("Đã xóa cư dân");
        }
        if (resident.getStatus() == ResidentStatus.INACTIVE) {
            return new MessageResponse("Cư dân đã ở trạng thái ngừng quản lý");
        }
        Optional<ApartmentResident> current = linkRepository.findCurrentByResidentId(id);
        if (current.isPresent()) {
            Apartment apartment = current.get().getApartment();
            LocalDate today = LocalDate.now();
            householdService.endCurrentLink(resident, null, today);
            changeService.record(resident, apartment, ResidentChangeType.GIAM_NHAN_KHAU, today,
                    "Ngừng quản lý cư dân", null);
        }
        resident.setStatus(ResidentStatus.INACTIVE);
        residentRepository.save(resident);
        return new MessageResponse("Cư dân đã có dữ liệu liên quan nên được chuyển sang ngừng quản lý");
    }

    public ResidentDetailResponse get(Long id) {
        return toDetail(getEntity(id));
    }

    public PageResponse<ResidentResponse> search(String keyword, String nationalId, String apartmentCode,
                                                 Integer floor, ResidentStatus status, int page, int size) {
        Page<Resident> result = residentRepository.findAll(
                ResidentSpecification.search(keyword, nationalId, apartmentCode, floor, status),
                Paging.of(page, size, Sort.by(Sort.Order.asc("fullName"), Sort.Order.asc("id"))));
        List<Long> ids = result.getContent().stream().map(Resident::getId).toList();
        Map<Long, ApartmentResident> currentLinks = ids.isEmpty() ? Map.of()
                : linkRepository.findCurrentByResidentIds(ids).stream()
                        .collect(Collectors.toMap(l -> l.getResident().getId(), Function.identity(), (a, b) -> a));
        return PageResponse.from(result, r -> mapper.toResponse(r, currentLinks.get(r.getId())));
    }

    /** Gán cư dân (chưa có căn hộ hiện tại) vào căn hộ; ghi CHUYEN_DEN vào sổ biến động. */
    @Transactional
    public ResidentDetailResponse assignToApartment(Long id, AssignResidentToApartmentRequest request) {
        Resident resident = getEntity(id);
        linkAndLog(resident, request, ResidentChangeType.CHUYEN_DEN);
        return toDetail(resident);
    }

    /** Đặt cư dân làm chủ hộ của căn hộ đang ở; ghi THAY_DOI_THONG_TIN vào sổ biến động. */
    @Transactional
    public ResidentDetailResponse setHouseholdHead(Long id, String formerHeadRelation) {
        Resident resident = getEntity(id);
        boolean alreadyHead = linkRepository.findCurrentByResidentId(id)
                .map(ApartmentResident::isHeadOfHousehold).orElse(false);
        ApartmentResident link = householdService.setHead(resident, formerHeadRelation);
        if (!alreadyHead) {
            changeService.record(resident, link.getApartment(), ResidentChangeType.THAY_DOI_THONG_TIN,
                    LocalDate.now(), "Đổi chủ hộ: " + resident.getFullName() + " là chủ hộ mới", null);
        }
        return toDetail(resident);
    }

    // ---- API nội bộ ----

    public Resident getEntity(Long id) {
        return residentRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy cư dân với id " + id));
    }

    // ---- helpers ----

    private void linkAndLog(Resident resident, AssignResidentToApartmentRequest request, ResidentChangeType type) {
        Apartment apartment = apartmentService.getEntity(request.apartmentId());
        LocalDate start = request.startDate() != null ? request.startDate() : LocalDate.now();
        householdService.attach(resident, apartment, request.relationToHead(),
                Boolean.TRUE.equals(request.headOfHousehold()), start);
        changeService.record(resident, apartment, type, start, null, null);
    }

    private ResidentDetailResponse toDetail(Resident resident) {
        return mapper.toDetail(resident,
                linkRepository.findHistoryByResidentId(resident.getId()),
                changeRepository.findTop50ByResident_IdOrderByOccurredOnDescIdDesc(resident.getId()));
    }

    private static String trimToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
