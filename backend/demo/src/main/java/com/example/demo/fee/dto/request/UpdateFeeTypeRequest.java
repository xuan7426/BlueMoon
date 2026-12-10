package com.example.demo.fee.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateFeeTypeRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 30) String category,
        @Size(max = 30) String unit,
        @Size(max = 100) String calculationMethod,
        @NotBlank @Size(max = 20) String collectionCycle
) {}
