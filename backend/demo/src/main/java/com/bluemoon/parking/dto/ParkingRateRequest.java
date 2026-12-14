package com.bluemoon.parking.dto;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
public record ParkingRateRequest(@NotBlank @Pattern(regexp="CAR|MOTORBIKE|BICYCLE") String vehicleType,@NotNull @DecimalMin("0.00") BigDecimal amount,@NotNull LocalDate fromDate,LocalDate toDate) {}
