package com.bluemoon.utility.service;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.apartment.entity.ApartmentStatus;
import com.bluemoon.apartment.repository.ApartmentRepository;
import com.bluemoon.collection.entity.FeePeriod;
import com.bluemoon.collection.repository.FeePeriodRepository;
import com.bluemoon.common.BusinessException;
import com.bluemoon.common.NotFoundException;
import com.bluemoon.utility.dto.UpdateUtilityTypeRequest;
import com.bluemoon.utility.dto.UtilityNoticeRequest;
import com.bluemoon.utility.dto.UtilityReadingRequest;
import com.bluemoon.utility.dto.UtilityTypeRequest;
import com.bluemoon.utility.entity.UtilityCharge;
import com.bluemoon.utility.entity.UtilityNotice;
import com.bluemoon.utility.entity.UtilityReading;
import com.bluemoon.utility.entity.UtilityServiceType;
import com.bluemoon.utility.repository.UtilityChargeRepository;
import com.bluemoon.utility.repository.UtilityNoticeRepository;
import com.bluemoon.utility.repository.UtilityReadingRepository;
import com.bluemoon.utility.repository.UtilityServiceTypeRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class UtilityService {

    private final UtilityServiceTypeRepository types;
    private final UtilityReadingRepository readings;
    private final UtilityChargeRepository charges;
    private final UtilityNoticeRepository notices;
    private final ApartmentRepository apartments;
    private final FeePeriodRepository periods;

    public UtilityService(
            UtilityServiceTypeRepository types,
            UtilityReadingRepository readings,
            UtilityChargeRepository charges,
            UtilityNoticeRepository notices,
            ApartmentRepository apartments,
            FeePeriodRepository periods) {
        this.types = types;
        this.readings = readings;
        this.charges = charges;
        this.notices = notices;
        this.apartments = apartments;
        this.periods = periods;
    }

    public UtilityServiceType createType(UtilityTypeRequest request) {
        String code = request.code().trim();
        if (types.existsByCodeIgnoreCase(code)) {
            throw BusinessException.conflict("Mã dịch vụ đã tồn tại");
        }
        UtilityServiceType type = new UtilityServiceType();
        type.setCode(code);
        type.setName(request.name().trim());
        type.setUnit(request.unit().trim());
        type.setCalculation(request.calculation());
        type.setUnitPrice(request.unitPrice());
        type.setStatus("ACTIVE");
        return types.save(type);
    }

    public UtilityServiceType updateType(Long id, UpdateUtilityTypeRequest request) {
        UtilityServiceType type = types.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy loại dịch vụ"));
        String code = request.code().trim();
        if (types.existsByCodeIgnoreCaseAndIdNot(code, id)) {
            throw BusinessException.conflict("Mã dịch vụ đã được sử dụng bởi dịch vụ khác");
        }
        type.setCode(code);
        type.setName(request.name().trim());
        type.setUnit(request.unit().trim());
        type.setCalculation(request.calculation());
        type.setUnitPrice(request.unitPrice());
        type.setStatus(request.status());
        return types.save(type);
    }

    public UtilityReading saveReading(UtilityReadingRequest request) {
        FeePeriod period = periods.findById(request.feePeriodId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy kỳ thu"));
        requireOpenPeriod(period);
        Apartment apartment = apartments.findById(request.apartmentId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy căn hộ"));
        UtilityServiceType type = types.findById(request.serviceTypeId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy dịch vụ"));
        requireActiveType(type);

        if (!"METERED".equals(type.getCalculation())) {
            throw BusinessException.badRequest("Dịch vụ tính cố định không cần nhập chỉ số tiêu thụ");
        }
        if (request.startValue() == null || request.endValue() == null
                || request.startValue().signum() < 0
                || request.endValue().compareTo(request.startValue()) < 0) {
            throw BusinessException.badRequest("Chỉ số cuối phải lớn hơn hoặc bằng chỉ số đầu và không được âm");
        }

        UtilityReading reading = readings
                .findByApartment_IdAndServiceType_IdAndPeriod_Id(
                        apartment.getId(), type.getId(), period.getId())
                .orElseGet(UtilityReading::new);
        reading.setApartment(apartment);
        reading.setServiceType(type);
        reading.setPeriod(period);
        reading.setStartValue(request.startValue());
        reading.setEndValue(request.endValue());
        reading.setConsumption(request.endValue().subtract(request.startValue()));
        reading.setNote(request.note());
        return readings.save(reading);
    }

    public UtilityCharge generateCharge(Long apartmentId, Long serviceId, Long periodId) {
        Apartment apartment = apartments.findById(apartmentId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy căn hộ"));
        UtilityServiceType type = types.findById(serviceId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy dịch vụ"));
        FeePeriod period = periods.findById(periodId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy kỳ thu"));
        requireOpenPeriod(period);
        requireActiveType(type);
        requireConfiguredPrice(type);

        if (charges.existsByApartment_IdAndServiceType_IdAndPeriod_Id(apartmentId, serviceId, periodId)) {
            throw BusinessException.conflict("Khoản phí dịch vụ đã được lập cho căn hộ và kỳ này");
        }

        BigDecimal consumption = BigDecimal.ONE;
        BigDecimal start = null;
        BigDecimal end = null;
        if ("METERED".equals(type.getCalculation())) {
            UtilityReading reading = readings
                    .findByApartment_IdAndServiceType_IdAndPeriod_Id(apartmentId, serviceId, periodId)
                    .orElseThrow(() -> BusinessException.badRequest("Chưa nhập chỉ số dịch vụ cho căn hộ này"));
            consumption = reading.getConsumption();
            start = reading.getStartValue();
            end = reading.getEndValue();
        }

        UtilityCharge charge = new UtilityCharge();
        charge.setApartment(apartment);
        charge.setServiceType(type);
        charge.setPeriod(period);
        charge.setStartValue(start);
        charge.setEndValue(end);
        charge.setConsumption(consumption);
        charge.setUnitPrice(type.getUnitPrice()); // Snapshot: đổi giá sau này không sửa khoản phí đã lập.
        charge.setAmountDue(consumption.multiply(type.getUnitPrice()).setScale(2, RoundingMode.HALF_UP));
        return charges.save(charge);
    }

    public List<Map<String, Object>> searchReadings(Long periodId, Long serviceId, String keyword) {
        List<UtilityReading> rows = readings.findByPeriod_Id(periodId);
        String query = keyword == null || keyword.isBlank()
                ? null : keyword.trim().toLowerCase(Locale.ROOT);
        return rows.stream()
                .filter(row -> serviceId == null || serviceId.equals(row.getServiceType().getId()))
                .filter(row -> query == null
                        || row.getApartment().getCode().toLowerCase(Locale.ROOT).contains(query)
                        || row.getServiceType().getName().toLowerCase(Locale.ROOT).contains(query))
                .sorted((a, b) -> b.getId().compareTo(a.getId()))
                .map(row -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", row.getId());
                    item.put("apartmentId", row.getApartment().getId());
                    item.put("apartmentCode", row.getApartment().getCode());
                    item.put("serviceTypeId", row.getServiceType().getId());
                    item.put("serviceName", row.getServiceType().getName());
                    item.put("serviceCode", row.getServiceType().getCode());
                    item.put("periodId", row.getPeriod().getId());
                    item.put("periodName", row.getPeriod().getName());
                    item.put("startValue", row.getStartValue());
                    item.put("endValue", row.getEndValue());
                    item.put("consumption", row.getConsumption());
                    item.put("unit", row.getServiceType().getUnit());
                    item.put("unitPrice", row.getServiceType().getUnitPrice());
                    item.put("estimatedAmount", row.getConsumption()
                            .multiply(row.getServiceType().getUnitPrice()).setScale(2, RoundingMode.HALF_UP));
                    item.put("note", row.getNote());
                    return item;
                }).toList();
    }

    public Map<String, Object> previewBatch(Long serviceId, Long periodId) {
        UtilityServiceType type = types.findById(serviceId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy dịch vụ"));
        FeePeriod period = periods.findById(periodId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy kỳ thu"));
        requireOpenPeriod(period);
        requireActiveType(type);
        requireConfiguredPrice(type);

        List<Map<String, Object>> items = new ArrayList<>();
        List<String> alreadyGenerated = new ArrayList<>();
        List<String> missingReadings = new ArrayList<>();
        List<Apartment> activeApartments = apartments.findByStatusOrderByCodeAsc(ApartmentStatus.ACTIVE);

        for (Apartment apartment : activeApartments) {
            if (charges.existsByApartment_IdAndServiceType_IdAndPeriod_Id(
                    apartment.getId(), type.getId(), period.getId())) {
                alreadyGenerated.add(apartment.getCode());
                continue;
            }

            BigDecimal consumption = BigDecimal.ONE;
            BigDecimal start = null;
            BigDecimal end = null;
            if ("METERED".equals(type.getCalculation())) {
                UtilityReading reading = readings
                        .findByApartment_IdAndServiceType_IdAndPeriod_Id(
                                apartment.getId(), type.getId(), period.getId())
                        .orElse(null);
                if (reading == null) {
                    missingReadings.add(apartment.getCode());
                    continue;
                }
                consumption = reading.getConsumption();
                start = reading.getStartValue();
                end = reading.getEndValue();
            }

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("apartmentId", apartment.getId());
            item.put("apartmentCode", apartment.getCode());
            item.put("serviceTypeId", type.getId());
            item.put("serviceName", type.getName());
            item.put("periodId", period.getId());
            item.put("periodName", period.getName());
            item.put("startValue", start);
            item.put("endValue", end);
            item.put("consumption", consumption);
            item.put("unit", type.getUnit());
            item.put("unitPrice", type.getUnitPrice());
            item.put("amountDue", consumption.multiply(type.getUnitPrice()).setScale(2, RoundingMode.HALF_UP));
            items.add(item);
        }

        BigDecimal total = items.stream()
                .map(item -> (BigDecimal) item.get("amountDue"))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("items", items);
        result.put("createdCount", items.size());
        result.put("skippedCount", alreadyGenerated.size() + missingReadings.size());
        result.put("alreadyGeneratedCount", alreadyGenerated.size());
        result.put("missingReadingsCount", missingReadings.size());
        result.put("alreadyGeneratedApartments", alreadyGenerated);
        result.put("apartmentsMissingReadings", missingReadings);
        result.put("totalAmount", total);
        result.put("activeApartmentCount", activeApartments.size());
        return result;
    }

    public Map<String, Object> generateBatch(Long serviceId, Long periodId) {
        Map<String, Object> preview = previewBatch(serviceId, periodId);
        UtilityServiceType type = types.findById(serviceId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy dịch vụ"));
        FeePeriod period = periods.findById(periodId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy kỳ thu"));
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> items = (List<Map<String, Object>>) preview.get("items");

        int created = 0;
        for (Map<String, Object> item : items) {
            Long apartmentId = (Long) item.get("apartmentId");
            BigDecimal consumption = (BigDecimal) item.get("consumption");
            UtilityCharge charge = new UtilityCharge();
            charge.setApartment(apartments.findById(apartmentId)
                    .orElseThrow(() -> new NotFoundException("Không tìm thấy căn hộ")));
            charge.setServiceType(type);
            charge.setPeriod(period);
            charge.setStartValue((BigDecimal) item.get("startValue"));
            charge.setEndValue((BigDecimal) item.get("endValue"));
            charge.setConsumption(consumption);
            charge.setUnitPrice(type.getUnitPrice());
            charge.setAmountDue((BigDecimal) item.get("amountDue"));
            charges.save(charge);
            created++;
        }

        Map<String, Object> result = new LinkedHashMap<>(preview);
        result.put("created", created);
        result.put("createdCount", created);
        return result;
    }

    public UtilityNotice createNotice(UtilityNoticeRequest request) {
        UtilityNotice notice = new UtilityNotice();
        notice.setServiceType(types.findById(request.serviceTypeId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy dịch vụ")));
        notice.setPeriod(periods.findById(request.feePeriodId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy kỳ thu")));
        notice.setTitle(request.title());
        notice.setContent(request.content());
        notice.setAmount(request.amount());
        notice.setNoticeDate(request.noticeDate() == null ? LocalDate.now() : request.noticeDate());
        return notices.save(notice);
    }

    public List<UtilityNotice> notices(Long periodId) {
        return notices.findByPeriod_IdOrderByNoticeDateDesc(periodId);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> search(Long periodId, Long serviceId, String status, String keyword) {
        List<UtilityCharge> rows = charges.search(periodId, serviceId, status,
                keyword == null || keyword.isBlank() ? null : keyword.trim());
        BigDecimal due = rows.stream().map(UtilityCharge::getAmountDue)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal paid = rows.stream().map(UtilityCharge::getAmountPaid)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        List<Map<String, Object>> items = rows.stream().map(charge -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", charge.getId());
            item.put("apartmentId", charge.getApartment().getId());
            item.put("apartmentCode", charge.getApartment().getCode());
            item.put("serviceTypeId", charge.getServiceType().getId());
            item.put("serviceCode", charge.getServiceType().getCode());
            item.put("serviceName", charge.getServiceType().getName());
            item.put("periodId", charge.getPeriod().getId());
            item.put("periodName", charge.getPeriod().getName());
            item.put("unit", charge.getServiceType().getUnit());
            item.put("unitPrice", charge.getUnitPrice());
            item.put("startValue", charge.getStartValue());
            item.put("endValue", charge.getEndValue());
            item.put("consumption", charge.getConsumption());
            item.put("amountDue", charge.getAmountDue());
            item.put("amountPaid", charge.getAmountPaid());
            item.put("outstanding", charge.getAmountDue().subtract(charge.getAmountPaid()));
            item.put("remainingAmount", charge.getAmountDue().subtract(charge.getAmountPaid()));
            item.put("status", charge.getStatus());
            return item;
        }).toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("items", items);
        result.put("totalDue", due);
        result.put("totalPaid", paid);
        result.put("totalOutstanding", due.subtract(paid));
        result.put("collectionRate", due.signum() == 0 ? BigDecimal.ZERO
                : paid.multiply(BigDecimal.valueOf(100)).divide(due, 1, RoundingMode.HALF_UP));
        return result;
    }

    public Map<String, Object> pay(Long id, BigDecimal amount) {
        UtilityCharge charge = charges.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy khoản phí dịch vụ"));
        if (amount == null || amount.signum() <= 0) {
            throw BusinessException.badRequest("Số tiền thanh toán phải lớn hơn 0");
        }
        BigDecimal paid = charge.getAmountPaid().add(amount);
        if (paid.compareTo(charge.getAmountDue()) > 0) {
            throw BusinessException.badRequest("Số tiền thanh toán vượt số tiền phải thu");
        }
        charge.setAmountPaid(paid);
        charge.setStatus(paid.compareTo(charge.getAmountDue()) == 0 ? "PAID" : "PARTIALLY_PAID");
        return Map.of("id", id, "amountDue", charge.getAmountDue(), "amountPaid", paid,
                "outstanding", charge.getAmountDue().subtract(paid), "status", charge.getStatus());
    }

    private void requireOpenPeriod(FeePeriod period) {
        if (!"DANG_THU".equals(period.getStatus())) {
            throw BusinessException.badRequest("Kỳ thu chưa ở trạng thái đang thu");
        }
    }

    private void requireActiveType(UtilityServiceType type) {
        if (!"ACTIVE".equals(type.getStatus())) {
            throw BusinessException.badRequest("Loại dịch vụ đã ngừng hoạt động");
        }
    }

    private void requireConfiguredPrice(UtilityServiceType type) {
        if (type.getUnitPrice() == null || type.getUnitPrice().signum() <= 0) {
            throw BusinessException.badRequest("Dịch vụ chưa được cấu hình đơn giá lớn hơn 0. Vui lòng cập nhật đơn giá trước khi lập phí.");
        }
    }
}
