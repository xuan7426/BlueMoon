package com.bluemoon.collection.dto.response;
import com.bluemoon.collection.entity.ReceivableStatus;
import java.math.BigDecimal;
public record ReceivableResponse(Long id,String code,Long apartmentId,String apartmentCode,Long feePeriodId,String feePeriodName,Long feeTypeId,String feeTypeName,BigDecimal amountDue,BigDecimal amountPaid,BigDecimal outstanding,boolean mandatory,ReceivableStatus status) {}
