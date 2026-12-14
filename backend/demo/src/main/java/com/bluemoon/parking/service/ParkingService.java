
package com.bluemoon.parking.service;

import com.bluemoon.parking.entity.*;
import com.bluemoon.parking.repository.*;
import com.bluemoon.parking.dto.*;
import com.bluemoon.vehicle.repository.VehicleRepository;
import com.bluemoon.collection.repository.FeePeriodRepository;
import com.bluemoon.collection.entity.FeePeriod;
import com.bluemoon.common.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.*;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;

@Service
@Transactional
public class ParkingService {

    private final ParkingChargeRepository charges;
    private final ParkingRateRepository rates;
    private final VehicleRepository vehicles;
    private final FeePeriodRepository periods;

    public ParkingService(
            ParkingChargeRepository charges,
            ParkingRateRepository rates,
            VehicleRepository vehicles,
            FeePeriodRepository periods
    ) {
        this.charges = charges;
        this.rates = rates;
        this.vehicles = vehicles;
        this.periods = periods;
    }

    public ParkingRate saveRate(ParkingRateRequest request) {
        if (request.toDate() != null
                && request.toDate().isBefore(request.fromDate())) {
            throw BusinessException.badRequest(
                    "Ngày kết thúc phải từ ngày bắt đầu trở đi"
            );
        }

        ParkingRate rate = new ParkingRate();
        rate.setVehicleType(request.vehicleType());
        rate.setAmount(request.amount());
        rate.setFromDate(request.fromDate());
        rate.setToDate(request.toDate());

        return rates.save(rate);
    }

    public List<ParkingRate> listRates() {
        return rates.findAll();
    }

    private FeePeriod resolvePeriod(String period) {
        if (period == null || period.isBlank()) {
            throw BusinessException.badRequest("Thiếu kỳ thu");
        }

        String normalized = period.trim();

        List<FeePeriod> all = periods.findAll();

        Optional<FeePeriod> byName = all.stream()
                .filter(p -> normalized.equalsIgnoreCase(p.getName())
                        || normalized.equalsIgnoreCase(p.getCode()))
                .findFirst();

        if (byName.isPresent()) {
            return byName.get();
        }

        try {
            YearMonth month = YearMonth.parse(
                    normalized,
                    java.time.format.DateTimeFormatter.ofPattern("M/yyyy")
            );

            return all.stream()
                    .filter(p -> {
                        LocalDate start = p.getStartDate();
                        return start != null
                                && start.getYear() == month.getYear()
                                && start.getMonthValue() == month.getMonthValue();
                    })
                    .findFirst()
                    .orElseThrow(() -> new NotFoundException(
                            "Không tìm thấy kỳ thu " + normalized
                    ));
        } catch (java.time.format.DateTimeParseException ex) {
            throw BusinessException.badRequest(
                    "Kỳ thu phải có định dạng MM/YYYY"
            );
        }
    }

    private BigDecimal resolveRate(String vehicleType, LocalDate date) {
        return rates.findAll().stream()
                .filter(r -> vehicleType.equals(r.getVehicleType()))
                .filter(r -> "ACTIVE".equals(r.getStatus()))
                .filter(r -> !r.getFromDate().isAfter(date))
                .filter(r -> r.getToDate() == null
                        || !r.getToDate().isBefore(date))
                .max(Comparator.comparing(ParkingRate::getFromDate))
                .map(ParkingRate::getAmount)
                .orElseThrow(() -> BusinessException.badRequest(
                        "Chưa cấu hình đơn giá hiệu lực cho loại xe "
                                + vehicleType
                ));
    }

    public List<Map<String, Object>> generate(ParkingGenerateRequest request) {
        FeePeriod period = periods.findById(request.feePeriodId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy kỳ thu"));

        if (!"DANG_THU".equals(period.getStatus())) {
            throw BusinessException.badRequest(
                    "Kỳ thu chưa ở trạng thái đang thu"
            );
        }

        List<Map<String, Object>> result = new ArrayList<>();

        for (var vehicle : vehicles.search(null, null, "ACTIVE")) {
            if (charges.existsByVehicle_IdAndPeriod_Id(
                    vehicle.getId(), period.getId())) {
                continue;
            }

            BigDecimal amount = resolveRate(
                    vehicle.getType(),
                    period.getStartDate()
            );

            ParkingCharge charge = new ParkingCharge();
            charge.setVehicle(vehicle);
            charge.setPeriod(period);
            charge.setUnitPrice(amount);
            charge.setAmountDue(amount);

            charges.save(charge);

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("chargeId", charge.getId());
            item.put("vehicleId", vehicle.getId());
            item.put("plate", vehicle.getPlate());
            item.put("amount", amount);
            result.add(item);
        }

        return result;
    }

    public Map<String, Object> preview(
            String periodText,
            String apartmentCode,
            String vehicleType
    ) {
        FeePeriod period = resolvePeriod(periodText);

        List<Map<String, Object>> items = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;
        int duplicateCount = 0;

        for (var vehicle : vehicles.search(null, null, "ACTIVE")) {
            if (apartmentCode != null && !apartmentCode.isBlank()
                    && !apartmentCode.equalsIgnoreCase(
                            vehicle.getApartment().getCode())) {
                continue;
            }

            if (vehicleType != null && !vehicleType.isBlank()
                    && !vehicleType.equalsIgnoreCase(vehicle.getType())) {
                continue;
            }

            boolean duplicate = charges.existsByVehicle_IdAndPeriod_Id(
                    vehicle.getId(), period.getId()
            );

            BigDecimal amount = resolveRate(
                    vehicle.getType(), period.getStartDate()
            );

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("vehicleId", vehicle.getId());
            item.put("apartmentCode", vehicle.getApartment().getCode());
            item.put("licensePlate", vehicle.getPlate());
            item.put("vehicleType", vehicle.getType());
            item.put("unitPrice", amount);
            item.put("period", period.getName());
            item.put("amountDue", amount);
            item.put("status", duplicate ? "EXISTS" : "UNPAID");
            item.put("isDuplicate", duplicate);
            item.put("willUpdate", false);

            items.add(item);

            if (duplicate) {
                duplicateCount++;
            } else {
                totalAmount = totalAmount.add(amount);
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("period", period.getName());
        result.put("periodStartDate", period.getStartDate());
        result.put("canReapply", false);
        result.put("items", items);
        result.put("totalNew", items.size() - duplicateCount);
        result.put("totalAmount", totalAmount);
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> searchByPeriodText(
            String periodText, String vehicleType, String status, String keyword
    ) {
        Long periodId = periodText == null || periodText.isBlank()
                ? null : resolvePeriod(periodText).getId();
        return search(periodId, vehicleType, status, keyword);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> search(
            Long periodId,
            String vehicleType,
            String status,
            String keyword
    ) {
        List<ParkingCharge> rows = charges.search(
                periodId,
                vehicleType,
                status,
                keyword == null || keyword.isBlank()
                        ? null : keyword.trim()
        );

        BigDecimal due = BigDecimal.ZERO;
        BigDecimal paid = BigDecimal.ZERO;

        List<Map<String, Object>> items = new ArrayList<>();

        for (ParkingCharge charge : rows) {
            due = due.add(charge.getAmountDue());
            paid = paid.add(charge.getAmountPaid());

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", charge.getId());
            item.put("apartmentCode",
                    charge.getVehicle().getApartment().getCode());
            item.put("plate", charge.getVehicle().getPlate());
            item.put("licensePlate", charge.getVehicle().getPlate());
            item.put("vehicleType", charge.getVehicle().getType());
            item.put("periodId", charge.getPeriod().getId());
            item.put("periodName", charge.getPeriod().getName());
            item.put("period", charge.getPeriod().getName());
            item.put("amountDue", charge.getAmountDue());
            item.put("amountPaid", charge.getAmountPaid());
            item.put("remainingAmount",
                    charge.getAmountDue().subtract(charge.getAmountPaid()));
            item.put("outstanding",
                    charge.getAmountDue().subtract(charge.getAmountPaid()));
            item.put("status", charge.getStatus());

            items.add(item);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("items", items);
        result.put("totalVehicles", items.size());
        result.put("totalDue", due);
        result.put("totalPaid", paid);
        result.put("totalOutstanding", due.subtract(paid));
        return result;
    }

    public Map<String, Object> summary(
            String periodText,
            String vehicleType
    ) {
        Long periodId = periodText == null || periodText.isBlank()
                ? null : resolvePeriod(periodText).getId();

        Map<String, Object> data = search(
                periodId, vehicleType, null, null
        );

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalRegisteredVehicles", data.get("totalVehicles"));
        result.put("totalVehicles", data.get("totalVehicles"));
        result.put("totalAmountDue", data.get("totalDue"));
        result.put("totalAmountPaid", data.get("totalPaid"));
        result.put("totalRemainingAmount", data.get("totalOutstanding"));
        return result;
    }

    public Map<String, Object> pay(Long id, ParkingPaymentRequest request) {
        ParkingCharge charge = charges.findById(id)
                .orElseThrow(() -> new NotFoundException(
                        "Không tìm thấy phí gửi xe"
                ));

        BigDecimal next = charge.getAmountPaid().add(request.amount());

        if (next.compareTo(charge.getAmountDue()) > 0) {
            throw BusinessException.badRequest(
                    "Số tiền thanh toán vượt số tiền phải thu"
            );
        }

        charge.setAmountPaid(next);
        charge.setStatus(
                next.compareTo(charge.getAmountDue()) == 0
                        ? "PAID" : "PARTIALLY_PAID"
        );

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", id);
        result.put("amountDue", charge.getAmountDue());
        result.put("amountPaid", next);
        result.put("outstanding", charge.getAmountDue().subtract(next));
        result.put("status", charge.getStatus());
        return result;
    }
}
