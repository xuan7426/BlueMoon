package com.example.demo.collection.dto.request;
import jakarta.validation.constraints.NotBlank;
public record UpdateFeePeriodStatusRequest(@NotBlank String status) {}
