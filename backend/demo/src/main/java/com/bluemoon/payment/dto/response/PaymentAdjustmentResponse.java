package com.bluemoon.payment.dto.response;
import java.time.OffsetDateTime;
public record PaymentAdjustmentResponse(Long id,Long paymentId,String action,String reason,String adjustedBy,OffsetDateTime adjustedAt){}
