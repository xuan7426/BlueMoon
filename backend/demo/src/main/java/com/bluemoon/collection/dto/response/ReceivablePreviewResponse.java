package com.bluemoon.collection.dto.response;
import java.math.BigDecimal;
import java.util.List;
public record ReceivablePreviewResponse(Long feePeriodId,Long feeTypeId,int totalApartments,BigDecimal totalAmount,List<Item> items) { public record Item(Long apartmentId,String apartmentCode,BigDecimal area,BigDecimal unitPrice,BigDecimal amount,boolean alreadyGenerated){} }
