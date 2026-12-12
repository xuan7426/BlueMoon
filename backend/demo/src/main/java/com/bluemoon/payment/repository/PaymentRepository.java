package com.bluemoon.payment.repository;

import com.bluemoon.payment.entity.Payment;
import com.bluemoon.payment.entity.PaymentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long>, PaymentRepositoryCustom {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.id = :id")
    Optional<Payment> findByIdForUpdate(@Param("id") Long id);

    java.util.List<Payment> findByReceivable_IdAndStatusOrderByPaymentDateAscIdAsc(
            Long receivableId, PaymentStatus status);
}
