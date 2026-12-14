package com.bluemoon.receipt.entity;

import com.bluemoon.payment.entity.Payment;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "phieu_thu")
public class Receipt {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "phieu_thu_id")
    private Long id;

    @Column(name = "ma_phieu_thu", nullable = false, unique = true, length = 40)
    private String code;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "giao_dich_id", unique = true)
    private Payment payment;

    @Column(name = "ngay_lap", nullable = false, updatable = false)
    private LocalDateTime issuedAt;

    @Column(name = "nguoi_nop", length = 100)
    private String payerName;

    @Column(name = "noi_dung", columnDefinition = "TEXT")
    private String content;

    @Column(name = "so_tien", nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String note;

    @Column(name = "trang_thai", nullable = false, length = 20)
    private String status = "ISSUED";

    @PrePersist
    void onCreate() {
        if (issuedAt == null) issuedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public void setCode(String value) { this.code = value; }
    public Payment getPayment() { return payment; }
    public void setPayment(Payment value) { this.payment = value; }
    public LocalDateTime getIssuedAt() { return issuedAt; }
    public String getPayerName() { return payerName; }
    public void setPayerName(String value) { this.payerName = value; }
    public String getContent() { return content; }
    public void setContent(String value) { this.content = value; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal value) { this.amount = value; }
    public String getNote() { return note; }
    public void setNote(String value) { this.note = value; }
    public String getStatus() { return status; }
    public void setStatus(String value) { this.status = value; }
}
