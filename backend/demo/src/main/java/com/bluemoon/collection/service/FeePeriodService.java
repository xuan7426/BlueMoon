package com.bluemoon.collection.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.bluemoon.collection.dto.request.CreateFeePeriodRequest;
import com.bluemoon.collection.dto.request.UpdateFeePeriodStatusRequest;
import com.bluemoon.collection.dto.response.FeePeriodResponse;
import com.bluemoon.collection.entity.FeePeriod;
import com.bluemoon.collection.entity.FeePeriodType;
import com.bluemoon.collection.repository.FeePeriodRepository;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class FeePeriodService {

    private static final List<String> ALLOWED_STATUSES =
            List.of("MOI_TAO", "DANG_THU", "DA_DONG");

    private final FeePeriodRepository repository;

    public FeePeriodService(FeePeriodRepository repository) {
        this.repository = repository;
    }

    public FeePeriodResponse create(CreateFeePeriodRequest request) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Ngày kết thúc phải sau hoặc bằng ngày bắt đầu"
            );
        }

        if (request.dueDate() != null && (request.dueDate().isBefore(request.startDate()) || request.dueDate().isAfter(request.endDate()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hạn thanh toán phải nằm trong khoảng thời gian kỳ thu");
        }

        String code = request.code().trim();
        if (repository.existsByCode(code)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Mã kỳ thu đã tồn tại"
            );
        }

        FeePeriod period = new FeePeriod();
        period.setCode(code);
        period.setName(request.name().trim());
        period.setStartDate(request.startDate());
        period.setEndDate(request.endDate());
        period.setDueDate(request.dueDate());
        period.setPeriodType(request.periodType());
        period.setSuggestedAmount(request.periodType() == FeePeriodType.VAN_DONG ? request.suggestedAmount() : null);
        period.setStatus("MOI_TAO");

        return map(repository.save(period));
    }

    @Transactional(readOnly = true)
    public List<FeePeriodResponse> findAll() {
        return search(null, null, null, null);
    }

    @Transactional(readOnly = true)
    public List<FeePeriodResponse> search(
            FeePeriodType periodType,
            String status,
            LocalDate fromDate,
            LocalDate toDate
    ) {
        if (fromDate != null && toDate != null && toDate.isBefore(fromDate)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Ngày kết thúc tìm kiếm phải từ ngày bắt đầu trở đi"
            );
        }

        String normalizedStatus = normalizeStatus(status);
        return repository.search(periodType, normalizedStatus, fromDate, toDate)
                .stream()
                .map(this::map)
                .toList();
    }

    @Transactional(readOnly = true)
    public FeePeriodResponse findById(Long id) {
        return map(get(id));
    }

    public FeePeriodResponse updateStatus(
            Long id,
            UpdateFeePeriodStatusRequest request
    ) {
        String status = request.status().trim().toUpperCase();
        if (!ALLOWED_STATUSES.contains(status)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Trạng thái kỳ thu không hợp lệ"
            );
        }

        FeePeriod period = get(id);
        String current = period.getStatus();
        boolean allowed = current.equals(status)
                || ("MOI_TAO".equals(current) && "DANG_THU".equals(status))
                || ("DANG_THU".equals(current) && "DA_DONG".equals(status));
        if (!allowed) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không thể chuyển trạng thái kỳ thu từ " + current + " sang " + status
            );
        }
        period.setStatus(status);
        return map(repository.save(period));
    }

    private FeePeriod get(Long id) {
        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy kỳ thu"
                )
        );
    }

    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) {
            return null;
        }

        String normalized = status.trim().toUpperCase();
        if (!ALLOWED_STATUSES.contains(normalized)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Trạng thái kỳ thu không hợp lệ"
            );
        }
        return normalized;
    }

    private FeePeriodResponse map(FeePeriod period) {
        return new FeePeriodResponse(
                period.getId(),
                period.getCode(),
                period.getName(),
                period.getStartDate(),
                period.getEndDate(),
                period.getDueDate(),
                period.getPeriodType(),
                period.getStatus(),
                period.getSuggestedAmount()
        );
    }
}
