package com.bluemoon.payment.repository;
import com.bluemoon.payment.entity.PaymentAdjustment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface PaymentAdjustmentRepository extends JpaRepository<PaymentAdjustment,Long> { List<PaymentAdjustment> findByPayment_IdOrderByAdjustedAtDesc(Long paymentId); }
