package com.bluemoon.payment.entity;

import com.bluemoon.auth.entity.AdminUser;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "lich_su_dieu_chinh_thanh_toan")
public class PaymentAdjustment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "dieu_chinh_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "giao_dich_id", nullable = false)
    private Payment payment;

    @Convert(converter = PaymentAdjustmentActionConverter.class)
    @Column(name = "loai_dieu_chinh", nullable = false, length = 30)
    private String action;

    @Column(name = "so_tien_truoc", precision = 14, scale = 2)
    private BigDecimal amountBefore;

    @Column(name = "so_tien_sau", precision = 14, scale = 2)
    private BigDecimal amountAfter;

    @Column(name = "ly_do", nullable = false, columnDefinition = "TEXT")
    private String reason;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "admin_id", nullable = false)
    private AdminUser adjustedBy;

    @Column(name = "ngay_dieu_chinh", nullable = false, updatable = false)
    private LocalDateTime adjustedAt;

    @PrePersist
    void onCreate() {
        if (adjustedAt == null) adjustedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public Payment getPayment() { return payment; }
    public void setPayment(Payment value) { this.payment = value; }
    public String getAction() { return action; }
    public void setAction(String value) { this.action = value; }
    public BigDecimal getAmountBefore() { return amountBefore; }
    public void setAmountBefore(BigDecimal value) { this.amountBefore = value; }
    public BigDecimal getAmountAfter() { return amountAfter; }
    public void setAmountAfter(BigDecimal value) { this.amountAfter = value; }
    public String getReason() { return reason; }
    public void setReason(String value) { this.reason = value; }
    public AdminUser getAdjustedBy() { return adjustedBy; }
    public void setAdjustedBy(AdminUser value) { this.adjustedBy = value; }
    public OffsetDateTime getAdjustedAt() { return adjustedAt == null ? null : adjustedAt.atOffset(ZoneOffset.UTC); }
}
