package com.bluemoon.succession.dto;
import jakarta.validation.constraints.NotNull;
public record DesignateSuccessorRequest(@NotNull Long successorId) {}
