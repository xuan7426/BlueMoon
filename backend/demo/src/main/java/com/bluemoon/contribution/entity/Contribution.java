package com.bluemoon.contribution.entity;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.collection.entity.FeePeriod;
import com.bluemoon.fee.entity.FeeType;
import com.bluemoon.payment.entity.PaymentMethod;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

@Entity
@Table(name = "dong_gop_tu_nguyen")
public class Contribution {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "dong_gop_id")
    private Long id;

    @Column(name = "ma_dong_gop", nullable = false, unique = true, length = 40)
    private String code;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "can_ho_id", nullable = false)
    private Apartment apartment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ky_thu_id", nullable = false)
    private FeePeriod feePeriod;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "loai_khoan_thu_id", nullable = false)
    private FeeType feeType;

    @Column(name = "so_tien_thuc_nhan", nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(name = "ngay_dong_gop", nullable = false)
    private LocalDate contributionDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "phuong_thuc", nullable = false, length = 30)
    private PaymentMethod method;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "admin_id", nullable = false)
    private AdminUser recordedBy;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false, length = 20)
    private ContributionStatus status = ContributionStatus.CONFIRMED;

    @Column(name = "ghi_chu", length = 500)
    private String note;

    @Column(name = "ngay_tao", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = OffsetDateTime.now();
        }
        if (status == null) {
            status = ContributionStatus.CONFIRMED;
        }
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public void setCode(String value) { code = value; }
    public Apartment getApartment() { return apartment; }
    public void setApartment(Apartment value) { apartment = value; }
    public FeePeriod getFeePeriod() { return feePeriod; }
    public void setFeePeriod(FeePeriod value) { feePeriod = value; }
    public FeeType getFeeType() { return feeType; }
    public void setFeeType(FeeType value) { feeType = value; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal value) { amount = value; }
    public LocalDate getContributionDate() { return contributionDate; }
    public void setContributionDate(LocalDate value) { contributionDate = value; }
    public PaymentMethod getMethod() { return method; }
    public void setMethod(PaymentMethod value) { method = value; }
    public AdminUser getRecordedBy() { return recordedBy; }
    public void setRecordedBy(AdminUser value) { recordedBy = value; }
    public ContributionStatus getStatus() { return status; }
    public void setStatus(ContributionStatus value) { status = value; }
    public String getNote() { return note; }
    public void setNote(String value) { note = value; }
}
