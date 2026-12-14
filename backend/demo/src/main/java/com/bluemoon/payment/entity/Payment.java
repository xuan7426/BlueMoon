
package com.bluemoon.payment.entity;

import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.collection.entity.Receivable;
import com.bluemoon.parking.entity.ParkingCharge;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "giao_dich_thanh_toan")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "giao_dich_id")
    private Long id;

    @Column(
        name = "ma_giao_dich",
        nullable = false,
        unique = true,
        length = 40
    )
    private String code;

    // Mã phiếu thu được lưu trong bảng phieu_thu (V6).
    @Transient
    private String receiptNumber;

    // Khoản phải thu thông thường.
    // Có thể null nếu giao dịch thuộc phí gửi xe.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "khoan_phai_thu_id")
    private Receivable receivable;

    // Khoản phí gửi xe.
    // Có thể null nếu giao dịch thuộc khoản phải thu thông thường.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parking_charge_id")
    private ParkingCharge parkingCharge;

    @Column(
        name = "so_tien_thanh_toan",
        nullable = false,
        precision = 14,
        scale = 2
    )
    private BigDecimal amount;

    @Column(name = "ngay_thanh_toan", nullable = false)
    private LocalDateTime paymentDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "phuong_thuc", nullable = false, length = 30)
    private PaymentMethod method;

    // Giữ enum/API hiện tại (CANCELLED),
    // chuyển sang giá trị DB VOIDED qua converter.
    @Convert(converter = PaymentStatusConverter.class)
    @Column(name = "trang_thai", nullable = false, length = 20)
    private PaymentStatus status = PaymentStatus.CONFIRMED;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "admin_id", nullable = false)
    private AdminUser recordedBy;

    @Column(name = "ma_tham_chieu", length = 100)
    private String bankTransactionRef;

    @Transient
    private String payerName;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String note;

    @Column(name = "ngay_tao", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String value) {
        this.code = value;
    }

    public String getReceiptNumber() {
        return receiptNumber;
    }

    public void setReceiptNumber(String value) {
        this.receiptNumber = value;
    }

    public Receivable getReceivable() {
        return receivable;
    }

    public void setReceivable(Receivable value) {
        this.receivable = value;
    }

    public ParkingCharge getParkingCharge() {
        return parkingCharge;
    }

    public void setParkingCharge(ParkingCharge value) {
        this.parkingCharge = value;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal value) {
        this.amount = value;
    }

    public LocalDate getPaymentDate() {
        return paymentDate == null
            ? null
            : paymentDate.toLocalDate();
    }

    public LocalDateTime getPaymentDateTime() {
        return paymentDate;
    }

    public void setPaymentDate(LocalDate value) {
        this.paymentDate = value == null
            ? null
            : value.atStartOfDay();
    }

    public PaymentMethod getMethod() {
        return method;
    }

    public void setMethod(PaymentMethod value) {
        this.method = value;
    }

    public PaymentStatus getStatus() {
        return status;
    }

    public void setStatus(PaymentStatus value) {
        this.status = value;
    }

    public AdminUser getRecordedBy() {
        return recordedBy;
    }

    public void setRecordedBy(AdminUser value) {
        this.recordedBy = value;
    }

    public String getBankTransactionRef() {
        return bankTransactionRef;
    }

    public void setBankTransactionRef(String value) {
        this.bankTransactionRef = value;
    }

    public String getPayerName() {
        return payerName;
    }

    public void setPayerName(String value) {
        this.payerName = value;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String value) {
        this.note = value;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt == null
            ? null
            : createdAt.atOffset(ZoneOffset.UTC);
    }
}
