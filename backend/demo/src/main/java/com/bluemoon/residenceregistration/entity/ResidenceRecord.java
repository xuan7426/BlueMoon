package com.bluemoon.residenceregistration.entity;

import com.bluemoon.common.AuditableEntity;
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
import jakarta.persistence.Table;
import java.time.LocalDate;

// Bảng tam_tru_tam_vang (V3): hồ sơ tạm trú/tạm vắng của cư dân.
@Entity
@Table(name = "tam_tru_tam_vang")
public class ResidenceRecord extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "tam_tru_vang_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cu_dan_id", nullable = false)
    private Resident resident;

    @Column(name = "admin_id", nullable = false)
    private Long adminId;

    @Enumerated(EnumType.STRING)
    @Column(name = "loai_dang_ky", nullable = false, length = 20)
    private ResidenceType type;

    @Column(name = "tu_ngay", nullable = false)
    private LocalDate startDate;

    @Column(name = "den_ngay")
    private LocalDate endDate;

    @Column(name = "dia_chi_tam_tru", length = 255)
    private String address;

    @Column(name = "ly_do")
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false, length = 20)
    private ResidenceRecordStatus status = ResidenceRecordStatus.ACTIVE;

    public Long getId() { return id; }
    public Resident getResident() { return resident; }
    public void setResident(Resident resident) { this.resident = resident; }
    public Long getAdminId() { return adminId; }
    public void setAdminId(Long adminId) { this.adminId = adminId; }
    public ResidenceType getType() { return type; }
    public void setType(ResidenceType type) { this.type = type; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public ResidenceRecordStatus getStatus() { return status; }
    public void setStatus(ResidenceRecordStatus status) { this.status = status; }
}
