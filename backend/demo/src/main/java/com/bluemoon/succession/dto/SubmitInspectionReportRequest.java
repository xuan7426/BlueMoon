package com.bluemoon.succession.dto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
public record SubmitInspectionReportRequest(@NotBlank @Size(max=5000) String content) {}
