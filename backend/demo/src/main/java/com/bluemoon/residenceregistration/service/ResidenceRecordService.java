package com.bluemoon.residenceregistration.service;

import com.bluemoon.common.BusinessException;
import com.bluemoon.common.NotFoundException;
import com.bluemoon.common.PageResponse;
import com.bluemoon.common.Paging;
import com.bluemoon.resident.entity.ApartmentResident;
import com.bluemoon.resident.entity.Resident;
import com.bluemoon.resident.entity.ResidentStatus;
import com.bluemoon.resident.repository.ApartmentResidentRepository;
import com.bluemoon.resident.repository.ResidentRepository;
import com.bluemoon.residenceregistration.dto.request.CreateResidenceRecordRequest;
import com.bluemoon.residenceregistration.dto.request.UpdateResidenceRecordRequest;
import com.bluemoon.residenceregistration.dto.response.ResidenceRecordResponse;
import com.bluemoon.residenceregistration.entity.ResidenceRecord;
import com.bluemoon.residenceregistration.entity.ResidenceRecordStatus;
import com.bluemoon.residenceregistration.entity.ResidenceType;
import com.bluemoon.residenceregistration.repository.ResidenceRecordRepository;
import com.bluemoon.residenceregistration.specification.ResidenceRecordSpecification;
import com.bluemoon.security.CurrentUser;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/*
  UC15. Quy tắc:
  - ngày kết thúc không trước ngày bắt đầu;
  - TAM_VANG chỉ đăng ký cho cư dân đang cư trú tại một căn hộ;
  - hai hồ sơ ACTIVE cùng cư dân + cùng loại không được chồng lấn thời gian;
  - trạng thái cư trú của cư dân (Resident.status) KHÔNG bị ghi đè bởi hồ sơ tạm trú/tạm vắng.
 */
@Service
@Transactional(readOnly = true)
public class ResidenceRecordService {

    private static final LocalDate FAR_FUTURE = LocalDate.of(9999, 12, 31);
    private static final Long NO_EXCLUDE = -1L;

    private final ResidenceRecordRepository recordRepository;
    private final ResidentRepository residentRepository;
    private final ApartmentResidentRepository linkRepository;
    private final CurrentUser currentUser;

    public ResidenceRecordService(ResidenceRecordRepository recordRepository, ResidentRepository residentRepository,
                                  ApartmentResidentRepository linkRepository, CurrentUser currentUser) {
        this.recordRepository = recordRepository;
        this.residentRepository = residentRepository;
        this.linkRepository = linkRepository;
        this.currentUser = currentUser;
    }

    @Transactional
    public ResidenceRecordResponse create(CreateResidenceRecordRequest request) {
        Resident resident = residentRepository.findById(request.residentId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy cư dân với id " + request.residentId()));
        if (resident.getStatus() == ResidentStatus.INACTIVE) {
            throw BusinessException.conflict("Cư dân đã ngừng quản lý");
        }
        validateDates(request.startDate(), request.endDate());
        if (request.type() == ResidenceType.TAM_VANG
                && linkRepository.findCurrentByResidentId(resident.getId()).isEmpty()) {
            throw BusinessException.badRequest("Chỉ đăng ký tạm vắng cho cư dân đang cư trú tại một căn hộ");
        }
        checkOverlap(resident.getId(), request.type(), request.startDate(), request.endDate(), NO_EXCLUDE);

        ResidenceRecord record = new ResidenceRecord();
        record.setResident(resident);
        record.setAdminId(currentUser.adminId());
        record.setType(request.type());
        record.setStartDate(request.startDate());
        record.setEndDate(request.endDate());
        record.setAddress(trimToNull(request.address()));
        record.setReason(trimToNull(request.reason()));
        record.setStatus(ResidenceRecordStatus.ACTIVE);
        return toResponse(recordRepository.save(record), currentApartmentCode(resident.getId()));
    }

    @Transactional
    public ResidenceRecordResponse update(Long id, UpdateResidenceRecordRequest request) {
        ResidenceRecord record = getEntity(id);
        requireActive(record);
        validateDates(request.startDate(), request.endDate());
        checkOverlap(record.getResident().getId(), record.getType(), request.startDate(), request.endDate(), id);
        record.setStartDate(request.startDate());
        record.setEndDate(request.endDate());
        record.setAddress(trimToNull(request.address()));
        record.setReason(trimToNull(request.reason()));
        return toResponse(recordRepository.save(record), currentApartmentCode(record.getResident().getId()));
    }

    /**
     * Kết thúc hồ sơ: status = ENDED. Nếu ngày kết thúc dự kiến để trống hoặc ở tương lai, đặt bằng hôm nay
     * (không sớm hơn ngày bắt đầu).
     */
    @Transactional
    public ResidenceRecordResponse end(Long id) {
        ResidenceRecord record = getEntity(id);
        requireActive(record);
        LocalDate today = LocalDate.now();
        if (record.getEndDate() == null || record.getEndDate().isAfter(today)) {
            record.setEndDate(today.isBefore(record.getStartDate()) ? record.getStartDate() : today);
        }
        record.setStatus(ResidenceRecordStatus.ENDED);
        return toResponse(recordRepository.save(record), currentApartmentCode(record.getResident().getId()));
    }

    public ResidenceRecordResponse get(Long id) {
        ResidenceRecord record = getEntity(id);
        return toResponse(record, currentApartmentCode(record.getResident().getId()));
    }

    public PageResponse<ResidenceRecordResponse> search(Long residentId, Long apartmentId, ResidenceType type,
                                                        ResidenceRecordStatus status, LocalDate from, LocalDate to,
                                                        int page, int size) {
        if (from != null && to != null && to.isBefore(from)) {
            throw BusinessException.badRequest("Khoảng thời gian không hợp lệ: 'to' trước 'from'");
        }
        Page<ResidenceRecord> result = recordRepository.findAll(
                ResidenceRecordSpecification.search(residentId, apartmentId, type, status, from, to),
                Paging.of(page, size, Sort.by(Sort.Order.desc("startDate"), Sort.Order.desc("id"))));
        List<Long> residentIds = result.getContent().stream().map(r -> r.getResident().getId()).distinct().toList();
        Map<Long, ApartmentResident> links = residentIds.isEmpty() ? Map.of()
                : linkRepository.findCurrentByResidentIds(residentIds).stream()
                        .collect(Collectors.toMap(l -> l.getResident().getId(), Function.identity(), (a, b) -> a));
        return PageResponse.from(result, r -> {
            ApartmentResident link = links.get(r.getResident().getId());
            return toResponse(r, link == null ? null : link.getApartment().getCode());
        });
    }

    // ---- helpers ----

    private ResidenceRecord getEntity(Long id) {
        return recordRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy hồ sơ tạm trú/tạm vắng với id " + id));
    }

    private static void requireActive(ResidenceRecord record) {
        if (record.getStatus() != ResidenceRecordStatus.ACTIVE) {
            throw BusinessException.conflict("Hồ sơ đã kết thúc, không thể thay đổi");
        }
    }

    private static void validateDates(LocalDate start, LocalDate end) {
        if (end != null && end.isBefore(start)) {
            throw BusinessException.badRequest("Ngày kết thúc không được trước ngày bắt đầu");
        }
    }

    private void checkOverlap(Long residentId, ResidenceType type, LocalDate start, LocalDate end, Long excludeId) {
        LocalDate effectiveEnd = end != null ? end : FAR_FUTURE;
        if (recordRepository.existsOverlap(residentId, type, start, effectiveEnd, excludeId)) {
            throw BusinessException.conflict(
                    "Đã có hồ sơ " + type + " còn hiệu lực của cư dân này trùng khoảng thời gian");
        }
    }

    private String currentApartmentCode(Long residentId) {
        return linkRepository.findCurrentByResidentId(residentId)
                .map(l -> l.getApartment().getCode()).orElse(null);
    }

    private ResidenceRecordResponse toResponse(ResidenceRecord r, String currentApartmentCode) {
        boolean expired = r.getStatus() == ResidenceRecordStatus.ACTIVE
                && r.getEndDate() != null && r.getEndDate().isBefore(LocalDate.now());
        return new ResidenceRecordResponse(r.getId(), r.getResident().getId(), r.getResident().getFullName(),
                currentApartmentCode, r.getType(), r.getStartDate(), r.getEndDate(), r.getAddress(), r.getReason(),
                r.getStatus(), expired, r.getAdminId(), r.getCreatedAt(), r.getUpdatedAt());
    }

    private static String trimToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
