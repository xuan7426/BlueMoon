package com.example.demo.fee.mapper;

import com.example.demo.fee.dto.response.FeePriceResponse;
import com.example.demo.fee.dto.response.FeeTypeResponse;
import com.example.demo.fee.entity.FeePrice;
import com.example.demo.fee.entity.FeeType;
import org.springframework.stereotype.Component;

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
