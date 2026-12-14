package com.bluemoon.vehicle.dto;
import java.time.LocalDate;
public record VehicleResponse(Long id,String code,String plate,String type,String brand,String color,Long apartmentId,String apartmentCode,Long ownerId,String ownerName,LocalDate registeredAt,String status){}
