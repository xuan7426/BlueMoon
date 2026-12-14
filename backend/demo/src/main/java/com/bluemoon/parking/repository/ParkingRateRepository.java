
package com.bluemoon.parking.repository;

import com.bluemoon.parking.entity.ParkingRate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Optional;

public interface ParkingRateRepository
        extends JpaRepository<ParkingRate, Long> {

    Optional<ParkingRate>
    findFirstByVehicleTypeAndStatusOrderByFromDateDesc(
            String vehicleType,
            String status
    );

    Optional<ParkingRate>
    findFirstByVehicleTypeAndFromDate(
            String vehicleType,
            LocalDate fromDate
    );
}
