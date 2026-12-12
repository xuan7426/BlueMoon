package com.bluemoon.contribution.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ContributionResponse(Long id, String code, Long campaignId, String campaignCode,
        String campaignName, Long apartmentId, String apartmentCode, BigDecimal amount,
        LocalDate contributionDate, String method, String status, String recordedBy, String note) {}
