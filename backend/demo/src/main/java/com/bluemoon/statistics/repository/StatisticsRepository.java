
package com.bluemoon.statistics.repository;

import com.bluemoon.collection.entity.Receivable;
import com.bluemoon.collection.entity.ReceivableStatus;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StatisticsRepository extends JpaRepository<Receivable, Long> {

    @Query("""
        select
          coalesce(sum(case when r.feeType.mandatory = true then r.amountDue else 0 end), 0),
          coalesce(sum(case when r.feeType.mandatory = true then r.amountPaid else 0 end), 0),
          coalesce(sum(case when r.feeType.mandatory = true then 1 else 0 end), 0),
          coalesce(sum(case when r.feeType.mandatory = true and r.status = com.bluemoon.collection.entity.ReceivableStatus.PAID then 1 else 0 end), 0),
          coalesce(sum(case when r.feeType.mandatory = true and r.status = com.bluemoon.collection.entity.ReceivableStatus.PARTIALLY_PAID then 1 else 0 end), 0),
          coalesce(sum(case when r.feeType.mandatory = true and r.status = com.bluemoon.collection.entity.ReceivableStatus.UNPAID then 1 else 0 end), 0)
        from Receivable r
        where r.status <> com.bluemoon.collection.entity.ReceivableStatus.CANCELLED
          and (:fromDate is null or r.feePeriod.startDate >= :fromDate)
          and (:toDate is null or r.feePeriod.startDate <= :toDate)
          and (:period is null or r.feePeriod.code = :period or r.feePeriod.name = :period)
          and (:category is null or r.feeType.category = :category)
          and (:status is null or r.status = :status)
        """)
    List<Object[]> overview(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("period") String period,
            @Param("category") String category,
            @Param("status") ReceivableStatus status
    );

    @Query("""
        select r.feeType.id, r.feeType.code, r.feeType.name,
               sum(r.amountDue), sum(r.amountPaid),
               count(distinct r.apartment.id)
        from Receivable r
        where r.feeType.mandatory = true
          and r.status <> com.bluemoon.collection.entity.ReceivableStatus.CANCELLED
          and (:fromDate is null or r.feePeriod.startDate >= :fromDate)
          and (:toDate is null or r.feePeriod.startDate <= :toDate)
          and (:period is null or r.feePeriod.code = :period or r.feePeriod.name = :period)
          and (:category is null or r.feeType.category = :category)
          and (:status is null or r.status = :status)
        group by r.feeType.id, r.feeType.code, r.feeType.name
        order by r.feeType.name
        """)
    List<Object[]> byFeeType(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("period") String period,
            @Param("category") String category,
            @Param("status") ReceivableStatus status
    );

    @Query("""
        select r.feePeriod.name, sum(r.amountDue), sum(r.amountPaid)
        from Receivable r
        where r.feeType.mandatory = true
          and r.status <> com.bluemoon.collection.entity.ReceivableStatus.CANCELLED
          and (:fromDate is null or r.feePeriod.startDate >= :fromDate)
          and (:toDate is null or r.feePeriod.startDate <= :toDate)
          and (:period is null or r.feePeriod.code = :period or r.feePeriod.name = :period)
          and (:category is null or r.feeType.category = :category)
          and (:status is null or r.status = :status)
        group by r.feePeriod.id, r.feePeriod.name, r.feePeriod.startDate
        order by r.feePeriod.startDate
        """)
    List<Object[]> byPeriod(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("period") String period,
            @Param("category") String category,
            @Param("status") ReceivableStatus status
    );
}
