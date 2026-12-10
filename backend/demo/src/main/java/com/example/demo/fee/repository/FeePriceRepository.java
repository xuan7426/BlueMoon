package com.example.demo.fee.repository;

import com.example.demo.fee.entity.FeePrice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface FeePriceRepository extends JpaRepository<FeePrice, Long> {

    List<FeePrice> findByFeeType_IdOrderByValidFromDesc(Long feeTypeId);

    boolean existsByFeeType_IdAndValidFromLessThanEqualAndValidToGreaterThanEqual(
            Long feeTypeId, LocalDate validTo, LocalDate validFrom);

    boolean existsByFeeType_IdAndValidToIsNullAndValidFromLessThanEqual(
            Long feeTypeId, LocalDate validTo);

    boolean existsByFeeType_IdAndValidToGreaterThanEqual(
            Long feeTypeId, LocalDate validFrom);

    boolean existsByFeeType_IdAndValidToIsNull(Long feeTypeId);

    @Query("""
            SELECT price
            FROM FeePrice price
            WHERE price.feeType.id = :feeTypeId
              AND price.validFrom <= :effectiveDate
              AND (price.validTo IS NULL OR price.validTo >= :effectiveDate)
            ORDER BY price.validFrom DESC
            """)
    List<FeePrice> findEffectivePrices(
            @Param("feeTypeId") Long feeTypeId,
            @Param("effectiveDate") LocalDate effectiveDate
    );
}
