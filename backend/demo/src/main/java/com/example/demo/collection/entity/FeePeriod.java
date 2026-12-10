package com.example.demo.collection.entity;

import jakarta.persistence.*;

import java.time.LocalDate;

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

    @Enumerated(EnumType.STRING)
    @Column(name = "loai_ky_thu", nullable = false, length = 20)
    private FeePeriodType periodType;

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
    public FeePeriodType getPeriodType() { return periodType; }
    public void setPeriodType(FeePeriodType periodType) { this.periodType = periodType; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
