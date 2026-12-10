
package com.bluemoon.statistics.repository;

import com.bluemoon.collection.entity.Receivable;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Aggregate queries for mandatory receivables.
 *
 * V5 does not contain a mandatory_snapshot column. The mandatory flag is
 * therefore read from the related FeeType entity, matching the current schema.
 */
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
        """)
    Object[] overview(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate
    );

    @Query("""
        select r.feeType.id, r.feeType.code, r.feeType.name,
               sum(r.amountDue), sum(r.amountPaid), count(distinct r.apartment.id)
        from Receivable r
        where r.feeType.mandatory = true
          and r.status <> com.bluemoon.collection.entity.ReceivableStatus.CANCELLED
          and (:fromDate is null or r.feePeriod.startDate >= :fromDate)
          and (:toDate is null or r.feePeriod.startDate <= :toDate)
        group by r.feeType.id, r.feeType.code, r.feeType.name
        order by r.feeType.name
        """)
    List<Object[]> byFeeType(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate
    );
}
