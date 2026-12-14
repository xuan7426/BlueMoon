
package com.bluemoon.payment.service;

import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.auth.repository.AdminUserRepository;

import com.bluemoon.collection.entity.Receivable;
import com.bluemoon.collection.entity.ReceivableStatus;
import com.bluemoon.collection.repository.ReceivableRepository;

import com.bluemoon.common.BusinessException;
import com.bluemoon.common.NotFoundException;

import com.bluemoon.parking.dto.ParkingPaymentRequest;
import com.bluemoon.parking.entity.ParkingCharge;
import com.bluemoon.parking.repository.ParkingChargeRepository;

import com.bluemoon.payment.dto.request.AdjustPaymentRequest;
import com.bluemoon.payment.dto.request.CreatePaymentRequest;
import com.bluemoon.payment.dto.response.PaymentAdjustmentResponse;
import com.bluemoon.payment.dto.response.PaymentDetailResponse;
import com.bluemoon.payment.dto.response.PaymentResponse;

import com.bluemoon.payment.entity.Payment;
import com.bluemoon.payment.entity.PaymentAdjustment;
import com.bluemoon.payment.entity.PaymentMethod;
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
    private final ParkingChargeRepository parkingCharges;
    private final PaymentRepository payments;
    private final PaymentAdjustmentRepository adjustments;
    private final ReceiptRepository receipts;
    private final AdminUserRepository admins;
    private final CurrentUser currentUser;

    public PaymentService(
            ReceivableRepository receivables,
            ParkingChargeRepository parkingCharges,
            PaymentRepository payments,
            PaymentAdjustmentRepository adjustments,
            ReceiptRepository receipts,
            AdminUserRepository admins,
            CurrentUser currentUser
    ) {
        this.receivables = receivables;
        this.parkingCharges = parkingCharges;
        this.payments = payments;
        this.adjustments = adjustments;
        this.receipts = receipts;
        this.admins = admins;
        this.currentUser = currentUser;
    }

    /**
     * =========================================================
     * 1. THANH TOÁN KHOẢN PHẢI THU THÔNG THƯỜNG
     * =========================================================
     */
    public PaymentResponse create(CreatePaymentRequest request) {

        validatePaymentMethod(
                request.method(),
                request.bankTransactionRef()
        );

        Receivable receivable = receivables.findByIdForUpdate(
                request.receivableId()
        ).orElseThrow(() ->
                new NotFoundException("Không tìm thấy khoản phải thu")
        );

        if (receivable.getStatus() == ReceivableStatus.CANCELLED) {
            throw BusinessException.conflict(
                    "Không thể thanh toán khoản phải thu đã bị hủy"
            );
        }

        if (request.amount().compareTo(receivable.getOutstanding()) > 0) {
            throw BusinessException.badRequest(
                    "Số tiền thanh toán vượt quá số còn phải thu"
            );
        }

        AdminUser admin = getCurrentAdmin();

        Payment payment = new Payment();

        payment.setCode(generateCode("GD-"));
        payment.setReceivable(receivable);
        payment.setAmount(request.amount());
        payment.setPaymentDate(request.paymentDate());
        payment.setMethod(request.method());
        payment.setStatus(PaymentStatus.CONFIRMED);
        payment.setRecordedBy(admin);
        payment.setNote(request.note());

        payment.setBankTransactionRef(
                request.method() == PaymentMethod.BANK_TRANSFER
                        ? request.bankTransactionRef().trim()
                        : null
        );

        payment.setPayerName(
                request.payerName() == null
                        ? null
                        : request.payerName().trim()
        );

        payment = payments.save(payment);

        createReceipt(
                payment,
                request.amount(),
                request.payerName(),
                request.note(),
                "Phiếu thu cho giao dịch " + payment.getCode()
        );

        BigDecimal amountPaid = receivable.getAmountPaid()
                .add(request.amount());

        receivable.setAmountPaid(amountPaid);

        receivable.setStatus(
                amountPaid.compareTo(receivable.getAmountDue()) >= 0
                        ? ReceivableStatus.PAID
                        : ReceivableStatus.PARTIALLY_PAID
        );

        receivables.save(receivable);

        return toResponse(payment);
    }

    /**
     * =========================================================
     * 2. THANH TOÁN PHÍ GỬI XE
     * =========================================================
     */
    public PaymentResponse createParkingPayment(
            Long parkingChargeId,
            ParkingPaymentRequest request
    ) {

        validatePaymentMethod(
                request.method(),
                request.bankTransactionRef()
        );

        ParkingCharge charge = parkingCharges.findByIdForUpdate(
                parkingChargeId
        ).orElseThrow(() ->
                new NotFoundException("Không tìm thấy khoản phí gửi xe")
        );

        BigDecimal amountDue = charge.getAmountDue();

        BigDecimal amountPaid = charge.getAmountPaid() == null
                ? BigDecimal.ZERO
                : charge.getAmountPaid();

        BigDecimal outstanding = amountDue.subtract(amountPaid);

        if (outstanding.compareTo(BigDecimal.ZERO) <= 0) {
            throw BusinessException.conflict(
                    "Khoản phí gửi xe này đã được thanh toán đầy đủ"
            );
        }

        if (request.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw BusinessException.badRequest(
                    "Số tiền thanh toán phải lớn hơn 0"
            );
        }

        if (request.amount().compareTo(outstanding) > 0) {
            throw BusinessException.badRequest(
                    "Số tiền thanh toán vượt quá số còn phải thu"
            );
        }

        AdminUser admin = getCurrentAdmin();

        Payment payment = new Payment();

        payment.setCode(generateCode("GD-"));
        payment.setParkingCharge(charge);
        payment.setReceivable(null);

        payment.setAmount(request.amount());
        payment.setPaymentDate(request.paymentDate());
        payment.setMethod(request.method());
        payment.setStatus(PaymentStatus.CONFIRMED);
        payment.setRecordedBy(admin);
        payment.setNote(request.note());

        payment.setBankTransactionRef(
                request.method() == PaymentMethod.BANK_TRANSFER
                        ? request.bankTransactionRef().trim()
                        : null
        );

        payment.setPayerName(
                request.payerName() == null
                        ? null
                        : request.payerName().trim()
        );

        payment = payments.save(payment);

        String plate = charge.getVehicle() != null
                ? charge.getVehicle().getPlate()
                : "Không xác định";

        String period = charge.getPeriod() != null
                ? charge.getPeriod().getName()
                : "Không xác định";

        createReceipt(
                payment,
                request.amount(),
                request.payerName(),
                request.note(),
                "Thu phí gửi xe " + plate
                        + " - kỳ " + period
                        + " - giao dịch " + payment.getCode()
        );

        BigDecimal amountPaidAfter = amountPaid.add(
                request.amount()
        );

        charge.setAmountPaid(amountPaidAfter);

        charge.setStatus(
                amountPaidAfter.compareTo(amountDue) >= 0
                        ? "PAID"
                        : "PARTIALLY_PAID"
        );

        parkingCharges.save(charge);

        return toResponse(payment);
    }

    /**
     * =========================================================
     * 3. TRA CỨU DANH SÁCH GIAO DỊCH
     * =========================================================
     */
    @Transactional(readOnly = true)
    public List<PaymentResponse> search(
            Long receivableId,
            Long apartmentId,
            LocalDate fromDate,
            LocalDate toDate,
            PaymentStatus status
    ) {

        validateDateRange(fromDate, toDate);

        LocalDateTime from = fromDate == null
                ? null
                : fromDate.atStartOfDay();

        LocalDateTime toExclusive = toDate == null
                ? null
                : toDate.plusDays(1).atStartOfDay();

        return payments.search(
                receivableId,
                apartmentId,
                from,
                toExclusive,
                status
        ).stream()
                .map(this::toResponse)
                .toList();
    }

    /**
     * =========================================================
     * 4. XEM CHI TIẾT GIAO DỊCH
     * =========================================================
     */
    @Transactional(readOnly = true)
    public PaymentDetailResponse get(Long id) {

        Payment payment = payments.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Không tìm thấy giao dịch")
                );

        attachReceiptNumber(payment);

        return PaymentMapper.toDetailResponse(payment);
    }

    /**
     * =========================================================
     * 5. HỦY GIAO DỊCH
     * Hỗ trợ cả khoản phải thu và phí gửi xe.
     * =========================================================
     */
    public PaymentResponse cancel(
            Long id,
            AdjustPaymentRequest request
    ) {

        Payment payment = payments.findByIdForUpdate(id)
                .orElseThrow(() ->
                        new NotFoundException("Không tìm thấy giao dịch")
                );

        if (payment.getStatus() != PaymentStatus.CONFIRMED) {
            throw BusinessException.conflict(
                    "Chỉ có thể hủy giao dịch đang được xác nhận"
            );
        }

        if (request.reason() == null || request.reason().isBlank()) {
            throw BusinessException.badRequest(
                    "Vui lòng nhập lý do hủy giao dịch"
            );
        }

        AdminUser admin = getCurrentAdmin();

        if (payment.getReceivable() != null) {

            cancelReceivablePayment(payment);

        } else if (payment.getParkingCharge() != null) {

            cancelParkingPayment(payment);

        } else {

            throw BusinessException.conflict(
                    "Giao dịch không liên kết với khoản thu hợp lệ"
            );
        }

        payment.setStatus(PaymentStatus.CANCELLED);

        payments.save(payment);

        PaymentAdjustment adjustment = new PaymentAdjustment();

        adjustment.setPayment(payment);
        adjustment.setAction("CANCEL");
        adjustment.setAmountBefore(payment.getAmount());
        adjustment.setAmountAfter(BigDecimal.ZERO);
        adjustment.setReason(request.reason().trim());
        adjustment.setAdjustedBy(admin);

        adjustments.save(adjustment);

        receipts.findByPayment_Id(payment.getId())
                .ifPresent(receipt -> {
                    receipt.setStatus("CANCELLED");
                    receipts.save(receipt);
                });

        attachReceiptNumber(payment);

        return PaymentMapper.toResponse(payment);
    }

    /**
     * Hoàn lại tiền cho khoản phải thu thông thường.
     */
    private void cancelReceivablePayment(Payment payment) {

        Receivable receivable = receivables.findByIdForUpdate(
                payment.getReceivable().getId()
        ).orElseThrow(() ->
                new NotFoundException("Không tìm thấy khoản phải thu")
        );

        BigDecimal amountBefore = receivable.getAmountPaid();

        if (amountBefore.compareTo(payment.getAmount()) < 0) {
            throw BusinessException.conflict(
                    "Dữ liệu số tiền đã thu không nhất quán"
            );
        }

        BigDecimal amountAfter = amountBefore.subtract(
                payment.getAmount()
        );

        receivable.setAmountPaid(amountAfter);

        if (receivable.getStatus() != ReceivableStatus.CANCELLED) {

            receivable.setStatus(
                    amountAfter.compareTo(BigDecimal.ZERO) == 0
                            ? ReceivableStatus.UNPAID
                            : amountAfter.compareTo(
                                    receivable.getAmountDue()
                            ) >= 0
                                ? ReceivableStatus.PAID
                                : ReceivableStatus.PARTIALLY_PAID
            );
        }

        receivables.save(receivable);
    }

    /**
     * Hoàn lại tiền cho phí gửi xe.
     */
    private void cancelParkingPayment(Payment payment) {

        ParkingCharge charge = parkingCharges.findByIdForUpdate(
                payment.getParkingCharge().getId()
        ).orElseThrow(() ->
                new NotFoundException("Không tìm thấy phí gửi xe")
        );

        BigDecimal amountBefore = charge.getAmountPaid() == null
                ? BigDecimal.ZERO
                : charge.getAmountPaid();

        if (amountBefore.compareTo(payment.getAmount()) < 0) {
            throw BusinessException.conflict(
                    "Dữ liệu số tiền phí gửi xe không nhất quán"
            );
        }

        BigDecimal amountAfter = amountBefore.subtract(
                payment.getAmount()
        );

        charge.setAmountPaid(amountAfter);

        charge.setStatus(
                amountAfter.compareTo(BigDecimal.ZERO) == 0
                        ? "UNPAID"
                        : "PARTIALLY_PAID"
        );

        parkingCharges.save(charge);
    }

    /**
     * =========================================================
     * 6. LỊCH SỬ ĐIỀU CHỈNH GIAO DỊCH
     * =========================================================
     */
    @Transactional(readOnly = true)
    public List<PaymentAdjustmentResponse> adjustments(
            Long paymentId
    ) {

        if (!payments.existsById(paymentId)) {
            throw new NotFoundException("Không tìm thấy giao dịch");
        }

        return adjustments
                .findByPayment_IdOrderByAdjustedAtDesc(paymentId)
                .stream()
                .map(adjustment -> new PaymentAdjustmentResponse(
                        adjustment.getId(),
                        adjustment.getPayment().getId(),
                        adjustment.getAction(),
                        adjustment.getReason(),
                        adjustment.getAdjustedBy().getUsername(),
                        adjustment.getAdjustedAt()
                ))
                .toList();
    }

    /**
     * =========================================================
     * 7. TẠO PHIẾU THU
     * Dùng chung cho khoản phải thu và phí gửi xe.
     * =========================================================
     */
    private void createReceipt(
            Payment payment,
            BigDecimal amount,
            String payerName,
            String note,
            String content
    ) {

        Receipt receipt = new Receipt();

        receipt.setPayment(payment);
        receipt.setCode(generateCode("PT-"));
        receipt.setAmount(amount);

        receipt.setPayerName(
                payerName == null
                        ? null
                        : payerName.trim()
        );

        receipt.setNote(note);
        receipt.setContent(content);

        receipts.save(receipt);

        payment.setReceiptNumber(receipt.getCode());
    }

    /**
     * =========================================================
     * 8. LẤY ADMIN ĐANG ĐĂNG NHẬP
     * =========================================================
     */
    private AdminUser getCurrentAdmin() {

        return admins.findById(currentUser.adminId())
                .orElseThrow(() ->
                        new NotFoundException(
                                "Không tìm thấy tài khoản admin đang đăng nhập"
                        )
                );
    }

    /**
     * =========================================================
     * 9. KIỂM TRA PHƯƠNG THỨC THANH TOÁN
     * =========================================================
     */
    private void validatePaymentMethod(
            PaymentMethod method,
            String bankTransactionRef
    ) {

        if (method == null) {
            throw BusinessException.badRequest(
                    "Vui lòng chọn phương thức thanh toán"
            );
        }

        if (method == PaymentMethod.BANK_TRANSFER
                && (bankTransactionRef == null
                || bankTransactionRef.isBlank())) {

            throw BusinessException.badRequest(
                    "Mã giao dịch ngân hàng không được để trống khi thanh toán chuyển khoản"
            );
        }
    }

    /**
     * =========================================================
     * 10. ÁNH XẠ RESPONSE
     * =========================================================
     */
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

    /**
     * =========================================================
     * 11. KIỂM TRA KHOẢNG NGÀY
     * =========================================================
     */
    private void validateDateRange(
            LocalDate fromDate,
            LocalDate toDate
    ) {

        if (fromDate != null
                && toDate != null
                && toDate.isBefore(fromDate)) {

            throw BusinessException.badRequest(
                    "Khoảng ngày không hợp lệ"
            );
        }
    }

    /**
     * =========================================================
     * 12. SINH MÃ GIAO DỊCH / PHIẾU THU
     * =========================================================
     */
    private String generateCode(String prefix) {

        return prefix
                + UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 12)
                .toUpperCase();
    }
}
