package com.example.demo.collection.repository;

import com.example.demo.collection.entity.FeePeriod;
import com.example.demo.collection.entity.FeePeriodType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface FeePeriodRepository extends JpaRepository<FeePeriod, Long> {

    boolean existsByCode(String code);

    @Query("""
            SELECT period
            FROM FeePeriod period
            WHERE (:periodType IS NULL OR period.periodType = :periodType)
              AND (:status IS NULL OR period.status = :status)
              AND (:fromDate IS NULL OR period.endDate >= :fromDate)
              AND (:toDate IS NULL OR period.startDate <= :toDate)
            ORDER BY period.startDate DESC, period.id DESC
            """)
    List<FeePeriod> search(
            @Param("periodType") FeePeriodType periodType,
            @Param("status") String status,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate
    );
}
