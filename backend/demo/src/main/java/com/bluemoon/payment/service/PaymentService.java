package com.bluemoon.payment.service;

import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.auth.repository.AdminUserRepository;
import com.bluemoon.collection.entity.Receivable;
import com.bluemoon.collection.entity.ReceivableStatus;
import com.bluemoon.collection.repository.ReceivableRepository;
import com.bluemoon.common.BusinessException;
import com.bluemoon.common.NotFoundException;
import com.bluemoon.payment.dto.request.AdjustPaymentRequest;
import com.bluemoon.payment.dto.request.CreatePaymentRequest;
import com.bluemoon.payment.dto.response.PaymentAdjustmentResponse;
import com.bluemoon.payment.dto.response.PaymentDetailResponse;
import com.bluemoon.payment.dto.response.PaymentResponse;
import com.bluemoon.payment.entity.Payment;
import com.bluemoon.payment.entity.PaymentAdjustment;
import com.bluemoon.payment.entity.PaymentStatus;
import com.bluemoon.payment.mapper.PaymentMapper;
import com.bluemoon.payment.repository.PaymentAdjustmentRepository;
import com.bluemoon.payment.repository.PaymentRepository;
import com.bluemoon.receipt.entity.Receipt;
import com.bluemoon.receipt.repository.ReceiptRepository;
import com.bluemoon.security.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class PaymentService {
    private final ReceivableRepository receivables;
    private final PaymentRepository payments;
    private final PaymentAdjustmentRepository adjustments;
    private final ReceiptRepository receipts;
    private final AdminUserRepository admins;
    private final CurrentUser currentUser;

    public PaymentService(ReceivableRepository receivables,
                          PaymentRepository payments,
                          PaymentAdjustmentRepository adjustments,
                          ReceiptRepository receipts,
                          AdminUserRepository admins,
                          CurrentUser currentUser) {
        this.receivables = receivables;
        this.payments = payments;
        this.adjustments = adjustments;
        this.receipts = receipts;
        this.admins = admins;
        this.currentUser = currentUser;
    }

    public PaymentResponse create(CreatePaymentRequest request) {
        if (request.method() == com.bluemoon.payment.entity.PaymentMethod.BANK_TRANSFER
                && (request.bankTransactionRef() == null || request.bankTransactionRef().isBlank())) {
            throw BusinessException.badRequest("Mã giao dịch ngân hàng không được để trống khi thanh toán chuyển khoản");
        }
        Receivable receivable = receivables.findByIdForUpdate(request.receivableId())
        .orElseThrow(() -> new NotFoundException("Không tìm thấy khoản phải thu"));

        if (receivable.getStatus() == ReceivableStatus.CANCELLED) {
            throw BusinessException.conflict("Không thể thanh toán khoản phải thu đã bị hủy");
        }
        if (request.amount().compareTo(receivable.getOutstanding()) > 0) {
            throw BusinessException.badRequest("Số tiền thanh toán vượt quá số còn phải thu");
        }

        // admin_id là NOT NULL trong V5: không được nuốt lỗi xác thực rồi ghi giao dịch thiếu admin.
        AdminUser admin = admins.findById(currentUser.adminId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản admin đang đăng nhập"));

        Payment payment = new Payment();
        payment.setCode(generateCode("GD-"));
        payment.setReceivable(receivable);
        payment.setAmount(request.amount());
        payment.setPaymentDate(request.paymentDate());
        payment.setMethod(request.method());
        payment.setStatus(PaymentStatus.CONFIRMED);
        payment.setRecordedBy(admin);
        payment.setNote(request.note());
        payment.setBankTransactionRef(request.method() == com.bluemoon.payment.entity.PaymentMethod.BANK_TRANSFER
                ? (request.bankTransactionRef() == null ? null : request.bankTransactionRef().trim()) : null);
        payment.setPayerName(request.payerName() == null ? null : request.payerName().trim());
        payment = payments.save(payment);

        // Phiếu thu thuộc bảng phieu_thu (V6), không lưu cột giả trong giao_dich_thanh_toan.
        Receipt receipt = new Receipt();
        receipt.setPayment(payment);
        receipt.setCode(generateCode("PT-"));
        receipt.setPayment(payment);
        receipt.setAmount(request.amount());
        receipt.setPayerName(request.payerName() == null ? null : request.payerName().trim());
        receipt.setNote(request.note());
        receipt.setContent("Phiếu thu cho giao dịch " + payment.getCode());
        receipts.save(receipt);
        payment.setReceiptNumber(receipt.getCode());

        receivable.setAmountPaid(receivable.getAmountPaid().add(request.amount()));
        receivable.setStatus(receivable.getAmountPaid().compareTo(receivable.getAmountDue()) >= 0
                ? ReceivableStatus.PAID : ReceivableStatus.PARTIALLY_PAID);
        receivables.save(receivable);
        return PaymentMapper.toResponse(payment);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> search(Long receivableId, Long apartmentId,
                                        LocalDate fromDate, LocalDate toDate, PaymentStatus status) {
        validateDateRange(fromDate, toDate);
        LocalDateTime from = fromDate == null ? null : fromDate.atStartOfDay();
        LocalDateTime toExclusive = toDate == null ? null : toDate.plusDays(1).atStartOfDay();
        // Dynamic Criteria query adds only filters that have values.
        // This avoids untyped NULL parameters in PostgreSQL.
        return payments.search(receivableId, apartmentId, from, toExclusive, status)
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PaymentDetailResponse get(Long id) {
        Payment payment = payments.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy giao dịch"));
        attachReceiptNumber(payment);
        return PaymentMapper.toDetailResponse(payment);
    }

    
    public PaymentResponse cancel(Long id, AdjustPaymentRequest request) {
        Payment payment = payments.findByIdForUpdate(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy giao dịch"));

        // Chỉ cho phép hủy giao dịch đang được xác nhận.
        if (payment.getStatus() != PaymentStatus.CONFIRMED) {
            throw BusinessException.conflict(
                    "Chỉ có thể hủy giao dịch đang được xác nhận");
        }

        Receivable receivable = receivables.findByIdForUpdate(
                        payment.getReceivable().getId())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy khoản phải thu"));

        if (receivable.getAmountPaid().compareTo(payment.getAmount()) < 0) {
            throw BusinessException.conflict(
                    "Dữ liệu số tiền đã thu không nhất quán");
        }

        AdminUser admin = admins.findById(currentUser.adminId())
                .orElseThrow(() -> new NotFoundException(
                        "Không tìm thấy tài khoản admin đang đăng nhập"));

        BigDecimal amountBefore = receivable.getAmountPaid();
        BigDecimal amountAfter = amountBefore.subtract(payment.getAmount());

        receivable.setAmountPaid(amountAfter);

        // Không làm thay đổi trạng thái CANCELLED của khoản phải thu.
        if (receivable.getStatus() != ReceivableStatus.CANCELLED) {
            receivable.setStatus(amountAfter.compareTo(BigDecimal.ZERO) == 0
                    ? ReceivableStatus.UNPAID
                    : (amountAfter.compareTo(receivable.getAmountDue()) >= 0
                        ? ReceivableStatus.PAID
                        : ReceivableStatus.PARTIALLY_PAID));
        }

        receivables.save(receivable);

        // Converter ánh xạ CANCELLED thành VOIDED trong V5.
        payment.setStatus(PaymentStatus.CANCELLED);
        payments.save(payment);

        // Converter ánh xạ CANCEL thành VOID trong V5.
        PaymentAdjustment adjustment = new PaymentAdjustment();
        adjustment.setPayment(payment);
        adjustment.setAction("CANCEL");
        adjustment.setAmountBefore(payment.getAmount());
        adjustment.setAmountAfter(BigDecimal.ZERO);
        adjustment.setReason(request.reason().trim());
        adjustment.setAdjustedBy(admin);
        adjustments.save(adjustment);

        // Phiếu thu bị hủy cùng giao dịch.
        receipts.findByPayment_Id(payment.getId()).ifPresent(receipt -> {
            receipt.setStatus("CANCELLED");
            receipts.save(receipt);
        });

        attachReceiptNumber(payment);
        return PaymentMapper.toResponse(payment);
    }


    @Transactional(readOnly = true)
    public List<PaymentAdjustmentResponse> adjustments(Long paymentId) {
        if (!payments.existsById(paymentId)) {
            throw new NotFoundException("Không tìm thấy giao dịch");
        }
        return adjustments.findByPayment_IdOrderByAdjustedAtDesc(paymentId).stream()
                .map(adjustment -> new PaymentAdjustmentResponse(
                        adjustment.getId(), adjustment.getPayment().getId(), adjustment.getAction(),
                        adjustment.getReason(), adjustment.getAdjustedBy().getUsername(),
                        adjustment.getAdjustedAt()))
                .toList();
    }

    private PaymentResponse toResponse(Payment payment) {
        attachReceiptNumber(payment);
        return PaymentMapper.toResponse(payment);
    }

    private void attachReceiptNumber(Payment payment) {
        receipts.findByPayment_Id(payment.getId())
                .ifPresent(receipt -> {
                    payment.setReceiptNumber(receipt.getCode());
                    payment.setPayerName(receipt.getPayerName());
                });
    }

    private void validateDateRange(LocalDate fromDate, LocalDate toDate) {
        if (fromDate != null && toDate != null && toDate.isBefore(fromDate)) {
            throw BusinessException.badRequest("Khoảng ngày không hợp lệ");
        }
    }

    private String generateCode(String prefix) {
        return prefix + UUID.randomUUID().toString().replace("-", "")
                .substring(0, 12).toUpperCase();
    }
}
