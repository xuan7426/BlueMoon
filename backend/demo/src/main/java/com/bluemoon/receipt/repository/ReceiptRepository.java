package com.bluemoon.receipt.repository;

import com.bluemoon.receipt.entity.Receipt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ReceiptRepository extends JpaRepository<Receipt, Long> {
    Optional<Receipt> findByPayment_Id(Long paymentId);
}
