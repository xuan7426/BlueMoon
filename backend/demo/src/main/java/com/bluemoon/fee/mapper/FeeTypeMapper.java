package com.bluemoon.fee.mapper;

import org.springframework.stereotype.Component;

import com.bluemoon.fee.dto.response.FeePriceResponse;
import com.bluemoon.fee.dto.response.FeeTypeResponse;
import com.bluemoon.fee.entity.FeePrice;
import com.bluemoon.fee.entity.FeeType;

@Component
public class FeeTypeMapper {

    public FeeTypeResponse toResponse(FeeType entity) {
        return new FeeTypeResponse(
                entity.getId(),
                entity.getCode(),
                entity.getName(),
                entity.getCategory(),
                entity.getUnit(),
                entity.getCalculationMethod(),
                entity.getCollectionCycle(),
                entity.getMandatory(),
                entity.getEffectiveFrom(),
                entity.getStatus()
        );
    }

    public FeePriceResponse toPriceResponse(FeePrice entity) {
        return new FeePriceResponse(
                entity.getId(),
                entity.getFeeType().getId(),
                entity.getAmount(),
                entity.getValidFrom(),
                entity.getValidTo()
        );
    }
}
