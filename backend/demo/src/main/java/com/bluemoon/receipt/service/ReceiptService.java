package com.bluemoon.receipt.service;

import com.bluemoon.common.BusinessException;
import com.bluemoon.common.NotFoundException;
import com.bluemoon.payment.entity.Payment;
import com.bluemoon.payment.entity.PaymentStatus;
import com.bluemoon.payment.repository.PaymentRepository;
import com.bluemoon.receipt.dto.response.ReceiptResponse;
import com.bluemoon.receipt.entity.Receipt;
import com.bluemoon.receipt.mapper.ReceiptMapper;
import com.bluemoon.receipt.repository.ReceiptRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class ReceiptService {
    private final PaymentRepository payments;
    private final ReceiptRepository receipts;

    public ReceiptService(PaymentRepository payments, ReceiptRepository receipts) {
        this.payments = payments;
        this.receipts = receipts;
    }

    @Transactional(readOnly = true)
    public ReceiptResponse getByPaymentId(Long paymentId) {
        Payment payment = payments.findById(paymentId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy phiếu thu"));
        Receipt receipt = receipts.findByPayment_Id(paymentId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy phiếu thu"));
        if (payment.getStatus() != PaymentStatus.CONFIRMED || !"ISSUED".equals(receipt.getStatus())) {
            throw new NotFoundException("Giao dịch không có phiếu thu hợp lệ");
        }
        return ReceiptMapper.toResponse(receipt, payment);
    }

    @Transactional(readOnly = true)
    public List<ReceiptResponse> search(Long apartmentId, LocalDate fromDate, LocalDate toDate) {
        if (fromDate != null && toDate != null && toDate.isBefore(fromDate)) {
            throw BusinessException.badRequest("Khoảng ngày không hợp lệ");
        }
        LocalDateTime from = fromDate == null ? null : fromDate.atStartOfDay();
        LocalDateTime toExclusive = toDate == null ? null : toDate.plusDays(1).atStartOfDay();
        return payments.search(null, apartmentId, from, toExclusive, PaymentStatus.CONFIRMED)
                .stream()
                .map(payment -> receipts.findByPayment_Id(payment.getId())
                        .filter(receipt -> "ISSUED".equals(receipt.getStatus()))
                        .map(receipt -> ReceiptMapper.toResponse(receipt, payment))
                        .orElse(null))
                .filter(java.util.Objects::nonNull)
                .toList();
    }
}
