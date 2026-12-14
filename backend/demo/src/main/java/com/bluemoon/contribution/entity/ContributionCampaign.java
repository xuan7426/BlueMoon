package com.bluemoon.contribution.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "dot_dong_gop_tu_nguyen")
public class ContributionCampaign {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "dot_dong_gop_id")
    private Long id;

    @Column(name = "ma_dot_dong_gop", nullable = false, unique = true, length = 40)
    private String code;

    @Column(name = "ten_dot_dong_gop", nullable = false, length = 150)
    private String name;

    @Column(name = "muc_dong_gop_de_xuat", precision = 14, scale = 2)
    private BigDecimal suggestedAmount;

    @Column(name = "ngay_bat_dau", nullable = false)
    private LocalDate startDate;

    @Column(name = "ngay_ket_thuc")
    private LocalDate endDate;

    @Column(name = "mo_ta", columnDefinition = "TEXT")
    private String description;

    @Column(name = "trang_thai", nullable = false, length = 20)
    private String status = "DRAFT";

    @Column(name = "ngay_tao", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist void onCreate() { if (createdAt == null) createdAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public BigDecimal getSuggestedAmount() { return suggestedAmount; }
    public void setSuggestedAmount(BigDecimal amount) { this.suggestedAmount = amount; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate date) { this.startDate = date; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate date) { this.endDate = date; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
