package com.bluemoon.collection.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Maps only columns present in the existing V4 ky_thu table. */
@Entity
@Table(name = "ky_thu")
public class FeePeriod {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ky_thu_id")
    private Long id;

    @Column(name = "ma_ky_thu", nullable = false, unique = true, length = 30)
    private String code;

    @Column(name = "ten_ky_thu", nullable = false, length = 100)
    private String name;

    @Column(name = "tu_ngay", nullable = false)
    private LocalDate startDate;

    @Column(name = "den_ngay", nullable = false)
    private LocalDate endDate;

    @Column(name = "han_thanh_toan")
    private LocalDate dueDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "loai_ky_thu", nullable = false, length = 20)
    private FeePeriodType periodType;

    // V4 has no muc_de_xuat column. Retain the existing API field without querying a nonexistent column.
    @Transient
    private BigDecimal suggestedAmount;

    @Column(name = "trang_thai", nullable = false, length = 20)
    private String status;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }
    public FeePeriodType getPeriodType() { return periodType; }
    public void setPeriodType(FeePeriodType periodType) { this.periodType = periodType; }
    public BigDecimal getSuggestedAmount() { return suggestedAmount; }
    public void setSuggestedAmount(BigDecimal suggestedAmount) { this.suggestedAmount = suggestedAmount; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
