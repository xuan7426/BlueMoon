package com.bluemoon.payment.repository;
import com.bluemoon.payment.entity.Payment;
import com.bluemoon.payment.entity.PaymentStatus;
import org.springframework.data.jpa.repository.*;
import jakarta.persistence.LockModeType;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.*;
public interface PaymentRepository extends JpaRepository<Payment,Long> {
 @Lock(LockModeType.PESSIMISTIC_WRITE) @Query("select p from Payment p where p.id=:id") Optional<Payment> findByIdForUpdate(@Param("id") Long id);
 @Query("select p from Payment p join fetch p.receivable r join fetch r.apartment join fetch r.feePeriod join fetch r.feeType left join fetch p.recordedBy where (:receivableId is null or r.id=:receivableId) and (:apartmentId is null or r.apartment.id=:apartmentId) and (:fromDate is null or p.paymentDate>=:fromDate) and (:toDate is null or p.paymentDate<:toDate) and (:status is null or p.status=:status) order by p.paymentDate desc,p.id desc")
 List<Payment> search(@Param("receivableId") Long receivableId,@Param("apartmentId") Long apartmentId,@Param("fromDate") LocalDateTime fromDate,@Param("toDate") LocalDateTime toDate,@Param("status") PaymentStatus status);
 List<Payment> findByReceivable_IdAndStatusOrderByPaymentDateAscIdAsc(Long receivableId,PaymentStatus status);
}
