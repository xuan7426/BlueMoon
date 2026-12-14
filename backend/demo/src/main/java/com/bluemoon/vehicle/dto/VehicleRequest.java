package com.bluemoon.vehicle.dto;
import jakarta.validation.constraints.*;
public record VehicleRequest(@NotBlank @Size(max=20) String plate,@NotBlank @Pattern(regexp="CAR|MOTORBIKE|BICYCLE") String type,@Size(max=80) String brand,@Size(max=40) String color,@NotNull Long apartmentId,Long ownerId,@Pattern(regexp="ACTIVE|INACTIVE") String status){}
