
package com.bluemoon.parking.repository;

import com.bluemoon.parking.entity.ParkingCharge;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Locale;
import java.util.Comparator;
import java.util.Optional;
import java.util.stream.Collectors;

public interface ParkingChargeRepository
        extends JpaRepository<ParkingCharge, Long> {

    boolean existsByVehicle_IdAndPeriod_Id(
            Long vehicleId,
            Long periodId
    );

    /**
     * Khóa bản ghi phí gửi xe trong transaction hiện tại.
     * Tránh hai admin thanh toán đồng thời cùng một khoản phí.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT c
        FROM ParkingCharge c
        WHERE c.id = :id
    """)
    Optional<ParkingCharge> findByIdForUpdate(
            @Param("id") Long id
    );

    /**
     * Tìm kiếm danh sách phí gửi xe theo kỳ thu,
     * loại phương tiện, trạng thái và từ khóa.
     */
    default List<ParkingCharge> search(
            Long periodId,
            String type,
            String status,
            String q
    ) {
        String query = q == null || q.isBlank()
                ? null
                : q.trim().toLowerCase(Locale.ROOT);

        return findAll()
                .stream()
                .filter(c ->
                        periodId == null
                                || periodId.equals(c.getPeriod().getId())
                )
                .filter(c ->
                        type == null
                                || type.isBlank()
                                || type.equals(c.getVehicle().getType())
                )
                .filter(c ->
                        status == null
                                || status.isBlank()
                                || status.equals(c.getStatus())
                )
                .filter(c -> {
                    if (query == null) {
                        return true;
                    }

                    String plate = c.getVehicle()
                            .getPlate()
                            .toLowerCase(Locale.ROOT);

                    String apartmentCode = c.getVehicle()
                            .getApartment()
                            .getCode()
                            .toLowerCase(Locale.ROOT);

                    return plate.contains(query)
                            || apartmentCode.contains(query);
                })
                .sorted(
                        Comparator.comparing(
                                ParkingCharge::getId
                        ).reversed()
                )
                .collect(Collectors.toList());
    }
}
