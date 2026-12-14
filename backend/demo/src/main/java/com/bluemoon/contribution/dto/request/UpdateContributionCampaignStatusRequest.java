package com.bluemoon.contribution.dto.request;

import jakarta.validation.constraints.NotBlank;

public record UpdateContributionCampaignStatusRequest(@NotBlank String status) {}
