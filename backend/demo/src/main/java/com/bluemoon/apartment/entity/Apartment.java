package com.bluemoon.apartment.entity;

import com.bluemoon.common.AuditableEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

/** Bảng can_ho (V2). Diện tích dùng để tính phí; khoản phải thu phải lưu snapshot diện tích. */
@Entity
@Table(name = "can_ho")
public class Apartment extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "can_ho_id")
    private Long id;

    @Column(name = "ma_can_ho", nullable = false, length = 20)
    private String code;

    @Column(name = "so_can_ho", nullable = false, length = 20)
    private String unitNumber;

    @Column(name = "tang_can_ho", nullable = false)
    private Integer floor;

    @Column(name = "dien_tich", nullable = false, precision = 8, scale = 2)
    private BigDecimal area;

    @Column(name = "loai_can_ho", length = 50)
    private String type;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai_su_dung", nullable = false, length = 20)
    private ApartmentStatus status = ApartmentStatus.ACTIVE;

    public Long getId() { return id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getUnitNumber() { return unitNumber; }
    public void setUnitNumber(String unitNumber) { this.unitNumber = unitNumber; }
    public Integer getFloor() { return floor; }
    public void setFloor(Integer floor) { this.floor = floor; }
    public BigDecimal getArea() { return area; }
    public void setArea(BigDecimal area) { this.area = area; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public ApartmentStatus getStatus() { return status; }
    public void setStatus(ApartmentStatus status) { this.status = status; }
}
