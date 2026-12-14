package com.bluemoon.payment.repository;

import com.bluemoon.payment.entity.Payment;
import com.bluemoon.payment.entity.PaymentStatus;

import java.time.LocalDateTime;
import java.util.List;

public interface PaymentRepositoryCustom {

    List<Payment> search(Long receivableId,
                         Long apartmentId,
                         LocalDateTime fromDate,
                         LocalDateTime toDate,
                         PaymentStatus status);
}
