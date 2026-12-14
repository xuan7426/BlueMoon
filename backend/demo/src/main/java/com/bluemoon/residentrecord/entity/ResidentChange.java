package com.bluemoon.residentrecord.entity;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.resident.entity.Resident;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.OffsetDateTime;

// Bảng bien_dong_nhan_khau (V3): sổ sự kiện biến động nhân khẩu, chỉ thêm mới, không sửa/xóa.
@Entity
@Table(name = "bien_dong_nhan_khau")
public class ResidentChange {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "bien_dong_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cu_dan_id")
    private Resident resident;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "can_ho_id", nullable = false)
    private Apartment apartment;

    @Column(name = "admin_id", nullable = false)
    private Long adminId;

    @Enumerated(EnumType.STRING)
    @Column(name = "loai_bien_dong", nullable = false, length = 30)
    private ResidentChangeType type;

    @Column(name = "thong_tin_lien_quan", length = 255)
    private String relatedInfo;

    @Column(name = "ngay_phat_sinh", nullable = false)
    private LocalDate occurredOn;

    @Column(name = "ly_do")
    private String reason;

    @Column(name = "ngay_tao", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = OffsetDateTime.now();
    }

    public Long getId() { return id; }
    public Resident getResident() { return resident; }
    public void setResident(Resident resident) { this.resident = resident; }
    public Apartment getApartment() { return apartment; }
    public void setApartment(Apartment apartment) { this.apartment = apartment; }
    public Long getAdminId() { return adminId; }
    public void setAdminId(Long adminId) { this.adminId = adminId; }
    public ResidentChangeType getType() { return type; }
    public void setType(ResidentChangeType type) { this.type = type; }
    public String getRelatedInfo() { return relatedInfo; }
    public void setRelatedInfo(String relatedInfo) { this.relatedInfo = relatedInfo; }
    public LocalDate getOccurredOn() { return occurredOn; }
    public void setOccurredOn(LocalDate occurredOn) { this.occurredOn = occurredOn; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
