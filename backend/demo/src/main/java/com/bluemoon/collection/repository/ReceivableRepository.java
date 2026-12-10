package com.bluemoon.collection.repository;
import com.bluemoon.collection.entity.Receivable;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
import java.time.LocalDate;
import com.bluemoon.collection.entity.ReceivableStatus;
public interface ReceivableRepository extends JpaRepository<Receivable,Long> {
 boolean existsByApartment_IdAndFeePeriod_IdAndFeeType_Id(Long apartmentId,Long periodId,Long feeTypeId);
 @Lock(LockModeType.PESSIMISTIC_WRITE) @Query("select r from Receivable r where r.id=:id") Optional<Receivable> findByIdForUpdate(@Param("id") Long id);
 @Query("select r from Receivable r join fetch r.apartment join fetch r.feePeriod join fetch r.feeType where (:apartmentId is null or r.apartment.id=:apartmentId) and (:periodId is null or r.feePeriod.id=:periodId) and (:feeTypeId is null or r.feeType.id=:feeTypeId) and (:status is null or r.status=:status) order by r.id desc")
 List<Receivable> search(@Param("apartmentId") Long apartmentId,@Param("periodId") Long periodId,@Param("feeTypeId") Long feeTypeId,@Param("status") ReceivableStatus status);
 @Query("select r from Receivable r join fetch r.apartment join fetch r.feePeriod join fetch r.feeType where r.feePeriod.id=:periodId and r.feeType.id=:feeTypeId order by r.apartment.code") List<Receivable> findForPeriodAndFee(@Param("periodId") Long periodId,@Param("feeTypeId") Long feeTypeId);
}
