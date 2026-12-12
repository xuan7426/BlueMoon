package com.bluemoon.contribution.entity;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.payment.entity.PaymentMethod;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Maps exactly to dong_gop_tu_nguyen in Flyway V6. */
@Entity
@Table(name = "dong_gop_tu_nguyen")
public class Contribution {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "dong_gop_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dot_dong_gop_id", nullable = false)
    private ContributionCampaign campaign;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "can_ho_id", nullable = false)
    private Apartment apartment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "admin_id", nullable = false)
    private AdminUser recordedBy;

    @Column(name = "ma_dong_gop", nullable = false, unique = true, length = 40)
    private String code;

    @Column(name = "so_tien_dong_gop", nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(name = "phuong_thuc", nullable = false, length = 30)
    private PaymentMethod method;

    @Column(name = "ngay_dong_gop", nullable = false)
    private LocalDateTime contributionDate;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false, length = 20)
    private ContributionStatus status = ContributionStatus.CONFIRMED;

    @Column(name = "ngay_tao", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (contributionDate == null) contributionDate = LocalDateTime.now();
        if (status == null) status = ContributionStatus.CONFIRMED;
    }

    public Long getId() { return id; }
    public ContributionCampaign getCampaign() { return campaign; }
    public void setCampaign(ContributionCampaign value) { campaign = value; }
    public Apartment getApartment() { return apartment; }
    public void setApartment(Apartment value) { apartment = value; }
    public AdminUser getRecordedBy() { return recordedBy; }
    public void setRecordedBy(AdminUser value) { recordedBy = value; }
    public String getCode() { return code; }
    public void setCode(String value) { code = value; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal value) { amount = value; }
    public PaymentMethod getMethod() { return method; }
    public void setMethod(PaymentMethod value) { method = value; }
    public LocalDateTime getContributionDateTime() { return contributionDate; }
    public void setContributionDate(LocalDateTime value) { contributionDate = value; }
    public String getNote() { return note; }
    public void setNote(String value) { note = value; }
    public ContributionStatus getStatus() { return status; }
    public void setStatus(ContributionStatus value) { status = value; }
}
