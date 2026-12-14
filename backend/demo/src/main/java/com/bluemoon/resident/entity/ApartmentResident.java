package com.bluemoon.resident.entity;

import com.bluemoon.apartment.entity.Apartment;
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

/*
 Bảng cu_dan_can_ho (V2): lịch sử cư trú. Liên kết hiện tại là bản ghi có ngay_ket_thuc IS NULL.
 DB đảm bảo: mỗi cư dân một liên kết hiện tại, mỗi căn hộ tối đa một chủ hộ hiện tại.
 */
@Entity
@Table(name = "cu_dan_can_ho")
public class ApartmentResident {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "cu_dan_can_ho_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cu_dan_id", nullable = false)
    private Resident resident;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "can_ho_id", nullable = false)
    private Apartment apartment;

    @Column(name = "quan_he_chu_ho", length = 50)
    private String relationToHead;

    @Column(name = "la_chu_ho", nullable = false)
    private boolean headOfHousehold;

    @Column(name = "ngay_bat_dau", nullable = false)
    private LocalDate startDate;

    @Column(name = "ngay_ket_thuc")
    private LocalDate endDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false, length = 20)
    private ApartmentLinkStatus status = ApartmentLinkStatus.ACTIVE;

    @Column(name = "ngay_tao", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = OffsetDateTime.now();
    }

    public boolean isCurrent() { return endDate == null; }

    public Long getId() { return id; }
    public Resident getResident() { return resident; }
    public void setResident(Resident resident) { this.resident = resident; }
    public Apartment getApartment() { return apartment; }
    public void setApartment(Apartment apartment) { this.apartment = apartment; }
    public String getRelationToHead() { return relationToHead; }
    public void setRelationToHead(String relationToHead) { this.relationToHead = relationToHead; }
    public boolean isHeadOfHousehold() { return headOfHousehold; }
    public void setHeadOfHousehold(boolean headOfHousehold) { this.headOfHousehold = headOfHousehold; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public ApartmentLinkStatus getStatus() { return status; }
    public void setStatus(ApartmentLinkStatus status) { this.status = status; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
