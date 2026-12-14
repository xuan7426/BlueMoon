package com.bluemoon.apartment.service;

import com.bluemoon.apartment.dto.request.CreateApartmentRequest;
import com.bluemoon.apartment.dto.request.UpdateApartmentRequest;
import com.bluemoon.apartment.dto.response.ApartmentDetailResponse;
import com.bluemoon.apartment.dto.response.ApartmentResponse;
import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.apartment.entity.ApartmentStatus;
import com.bluemoon.apartment.repository.ApartmentRepository;
import com.bluemoon.apartment.specification.ApartmentSpecification;
import com.bluemoon.common.BusinessException;
import com.bluemoon.common.NotFoundException;
import com.bluemoon.common.PageResponse;
import com.bluemoon.common.Paging;
import com.bluemoon.dto.common.MessageResponse;
import com.bluemoon.resident.entity.ApartmentResident;
import com.bluemoon.resident.repository.ApartmentResidentRepository;
import com.bluemoon.residentrecord.repository.ResidentChangeRepository;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * UC05–UC09. Module Fee của Dev 2 lấy dữ liệu căn hộ/diện tích qua {@link #getEntity(Long)} và
 * {@link #findAllActive()}, không tạo lại Entity Apartment.
 */
@Service
@Transactional(readOnly = true)
public class ApartmentService {

    private final ApartmentRepository apartmentRepository;
    private final ApartmentResidentRepository linkRepository;
    private final ResidentChangeRepository residentChangeRepository;

    public ApartmentService(ApartmentRepository apartmentRepository,
                            ApartmentResidentRepository linkRepository,
                            ResidentChangeRepository residentChangeRepository) {
        this.apartmentRepository = apartmentRepository;
        this.linkRepository = linkRepository;
        this.residentChangeRepository = residentChangeRepository;
    }

    @Transactional
    public ApartmentDetailResponse create(CreateApartmentRequest request) {
        String code = request.code().trim();
        if (apartmentRepository.existsByCode(code)) {
            throw BusinessException.conflict("Mã căn hộ đã tồn tại");
        }
        Apartment apartment = new Apartment();
        apartment.setCode(code);
        apartment.setUnitNumber(request.unitNumber().trim());
        apartment.setFloor(request.floor());
        apartment.setArea(request.area());
        apartment.setType(blankToNull(request.type()));
        apartment.setStatus(request.status() != null ? request.status() : ApartmentStatus.ACTIVE);
        return toDetail(apartmentRepository.save(apartment));
    }

    @Transactional
    public ApartmentDetailResponse update(Long id, UpdateApartmentRequest request) {
        Apartment apartment = getEntity(id);
        if (request.status() == ApartmentStatus.INACTIVE && apartment.getStatus() != ApartmentStatus.INACTIVE
                && linkRepository.existsByApartment_IdAndEndDateIsNull(id)) {
            throw BusinessException.conflict(
                    "Căn hộ vẫn còn cư dân đang cư trú, không thể chuyển sang ngừng sử dụng");
        }
        apartment.setUnitNumber(request.unitNumber().trim());
        apartment.setFloor(request.floor());
        apartment.setArea(request.area());
        apartment.setType(blankToNull(request.type()));
        apartment.setStatus(request.status());
        return toDetail(apartmentRepository.save(apartment));
    }

    /**
     * UC07. Còn cư dân đang ở: từ chối. Đã từng có cư dân/biến động: chuyển sang INACTIVE (xóa mềm).
     * Chưa có dữ liệu nào: xóa vật lý. Nếu bảng khác (khoản phải thu của Dev 2) đang tham chiếu,
     * khóa ngoại RESTRICT sẽ chặn và GlobalExceptionHandler trả 409.
     */
    @Transactional
    public MessageResponse delete(Long id) {
        Apartment apartment = getEntity(id);
        if (linkRepository.existsByApartment_IdAndEndDateIsNull(id)) {
            throw BusinessException.conflict(
                    "Căn hộ vẫn còn cư dân đang cư trú; hãy ghi nhận chuyển đi/giảm nhân khẩu trước");
        }
        boolean hasHistory = linkRepository.existsByApartment_Id(id) || residentChangeRepository.existsByApartment_Id(id);
        if (hasHistory) {
            if (apartment.getStatus() == ApartmentStatus.INACTIVE) {
                return new MessageResponse("Căn hộ đã ở trạng thái ngừng sử dụng");
            }
            apartment.setStatus(ApartmentStatus.INACTIVE);
            apartmentRepository.save(apartment);
            return new MessageResponse("Căn hộ đã có dữ liệu liên quan nên được chuyển sang ngừng sử dụng");
        }
        apartmentRepository.delete(apartment);
        apartmentRepository.flush();
        return new MessageResponse("Đã xóa căn hộ");
    }

    public ApartmentDetailResponse get(Long id) {
        return toDetail(getEntity(id));
    }

    public PageResponse<ApartmentResponse> search(String keyword, Integer floor, ApartmentStatus status,
                                                  String type, String headName, int page, int size) {
        Page<Apartment> result = apartmentRepository.findAll(
                ApartmentSpecification.search(keyword, floor, status, type, headName),
                Paging.of(page, size, Sort.by("code").ascending()));

        List<Long> ids = result.getContent().stream().map(Apartment::getId).toList();
        Map<Long, ApartmentResident> heads = new HashMap<>();
        Map<Long, Long> counts = new HashMap<>();
        if (!ids.isEmpty()) {
            heads = linkRepository.findCurrentHeads(ids).stream()
                    .collect(Collectors.toMap(l -> l.getApartment().getId(), l -> l, (a, b) -> a));
            for (Object[] row : linkRepository.countCurrentMembers(ids)) {
                counts.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
            }
        }
        Map<Long, ApartmentResident> headByApartment = heads;
        return PageResponse.from(result, a -> {
            ApartmentResident head = headByApartment.get(a.getId());
            return new ApartmentResponse(a.getId(), a.getCode(), a.getUnitNumber(), a.getFloor(), a.getArea(),
                    a.getType(), a.getStatus(),
                    head == null ? null
                            : new ApartmentResponse.Head(head.getResident().getId(), head.getResident().getFullName()),
                    counts.getOrDefault(a.getId(), 0L));
        });
    }

    // ---- API nội bộ cho module khác (Dev 2: lập khoản phải thu) ----

    public Apartment getEntity(Long id) {
        return apartmentRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy căn hộ với id " + id));
    }

    public List<Apartment> findAllActive() {
        return apartmentRepository.findByStatusOrderByCodeAsc(ApartmentStatus.ACTIVE);
    }

    // ---- helpers ----

    private ApartmentDetailResponse toDetail(Apartment a) {
        List<ApartmentDetailResponse.Member> members = linkRepository.findCurrentMembers(a.getId()).stream()
                .map(l -> new ApartmentDetailResponse.Member(l.getResident().getId(), l.getResident().getFullName(),
                        l.getRelationToHead(), l.isHeadOfHousehold(), l.getStartDate()))
                .toList();
        return new ApartmentDetailResponse(a.getId(), a.getCode(), a.getUnitNumber(), a.getFloor(), a.getArea(),
                a.getType(), a.getStatus(), a.getCreatedAt(), a.getUpdatedAt(), members.size(), members);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
