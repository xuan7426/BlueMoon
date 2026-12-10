package com.example.demo.fee.entity;

import jakarta.persistence.*;

import java.time.LocalDate;

@Entity
@Table(name = "loai_khoan_thu")
public class FeeType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "loai_khoan_thu_id")
    private Long id;

    @Column(name = "ma_khoan_thu", nullable = false, unique = true, length = 30)
    private String code;

    @Column(name = "ten_khoan_thu", nullable = false, length = 100)
    private String name;

    @Column(name = "nhom_khoan_thu", nullable = false, length = 30)
    private String category;

    @Column(name = "don_vi_tinh", length = 30)
    private String unit;

    @Column(name = "cach_tinh", length = 100)
    private String calculationMethod;

    @Column(name = "chu_ky_thu", nullable = false, length = 20)
    private String collectionCycle;

    @Column(name = "bat_buoc", nullable = false)
    private Boolean mandatory;

    @Column(name = "ngay_bat_dau_ap_dung", nullable = false)
    private LocalDate effectiveFrom;

    @Column(name = "trang_thai", nullable = false, length = 20)
    private String status;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }
    public String getCalculationMethod() { return calculationMethod; }
    public void setCalculationMethod(String calculationMethod) { this.calculationMethod = calculationMethod; }
    public String getCollectionCycle() { return collectionCycle; }
    public void setCollectionCycle(String collectionCycle) { this.collectionCycle = collectionCycle; }
    public Boolean getMandatory() { return mandatory; }
    public void setMandatory(Boolean mandatory) { this.mandatory = mandatory; }
    public LocalDate getEffectiveFrom() { return effectiveFrom; }
    public void setEffectiveFrom(LocalDate effectiveFrom) { this.effectiveFrom = effectiveFrom; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
