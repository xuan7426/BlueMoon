package com.bluemoon.contribution.dto.response;
import java.math.BigDecimal;import java.time.LocalDate;
public record ContributionResponse(Long id,String code,Long apartmentId,String apartmentCode,Long feePeriodId,String feePeriodName,Long feeTypeId,String feeTypeName,BigDecimal amount,LocalDate contributionDate,String method,String recordedBy,String note){}
