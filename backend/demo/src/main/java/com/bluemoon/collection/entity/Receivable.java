package com.bluemoon.collection.entity;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.fee.entity.FeeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import jakarta.persistence.UniqueConstraint;

import java.math.BigDecimal;

/**
 * Dev2 entity mapped to the existing V5 khoan_phai_thu table.
 * Do not add database columns here unless the team approves a migration.
 */
@Entity
@Table(
        name = "khoan_phai_thu",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_receivable_apartment_period_fee",
                columnNames = {"can_ho_id", "loai_khoan_thu_id", "ky_thu_id"}
        )
)
public class Receivable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "khoan_phai_thu_id")
    private Long id;

    // V5 has no ma_khoan_phai_thu column. Keep this as an API-facing derived value.
    @Transient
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

    // Snapshot fee configuration when the receivable is generated.
    @Column(name = "cach_tinh_snapshot", length = 100)
    private String calculationMethodSnapshot;

    @Column(name = "bat_buoc_snapshot", nullable = false)
    private boolean mandatorySnapshot;

    @Column(name = "don_gia_ap_dung", nullable = false, precision = 14, scale = 2)
    private BigDecimal unitPriceSnapshot;

    @Column(name = "dien_tich_ap_dung", precision = 10, scale = 2)
    private BigDecimal areaSnapshot;

    @Column(name = "so_tien_phai_thu", nullable = false, precision = 14, scale = 2)
    private BigDecimal amountDue;

    @Column(name = "so_tien_da_thu", nullable = false, precision = 14, scale = 2)
    private BigDecimal amountPaid = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false, length = 30)
    private ReceivableStatus status = ReceivableStatus.UNPAID;

    public BigDecimal getOutstanding() {
        if (amountDue == null) {
            return BigDecimal.ZERO;
        }
        return amountDue.subtract(amountPaid == null ? BigDecimal.ZERO : amountPaid)
                .max(BigDecimal.ZERO);
    }

    public Long getId() { return id; }

    public String getCode() {
        if (code != null && !code.isBlank()) {
            return code;
        }
        return id == null ? null : "PTT-" + id;
    }

    public void setCode(String code) { this.code = code; }
    public Apartment getApartment() { return apartment; }
    public void setApartment(Apartment apartment) { this.apartment = apartment; }
    public FeePeriod getFeePeriod() { return feePeriod; }
    public void setFeePeriod(FeePeriod feePeriod) { this.feePeriod = feePeriod; }
    public FeeType getFeeType() { return feeType; }
    public void setFeeType(FeeType feeType) { this.feeType = feeType; }
    public String getCalculationMethodSnapshot() { return calculationMethodSnapshot; }
    public void setCalculationMethodSnapshot(String calculationMethodSnapshot) {
        this.calculationMethodSnapshot = calculationMethodSnapshot;
    }
    public boolean isMandatorySnapshot() { return mandatorySnapshot; }
    public void setMandatorySnapshot(boolean mandatorySnapshot) {
        this.mandatorySnapshot = mandatorySnapshot;
    }
    public BigDecimal getUnitPriceSnapshot() { return unitPriceSnapshot; }
    public void setUnitPriceSnapshot(BigDecimal unitPriceSnapshot) { this.unitPriceSnapshot = unitPriceSnapshot; }
    public BigDecimal getAreaSnapshot() { return areaSnapshot; }
    public void setAreaSnapshot(BigDecimal areaSnapshot) { this.areaSnapshot = areaSnapshot; }
    public BigDecimal getAmountDue() { return amountDue; }
    public void setAmountDue(BigDecimal amountDue) { this.amountDue = amountDue; }
    public BigDecimal getAmountPaid() { return amountPaid; }
    public void setAmountPaid(BigDecimal amountPaid) { this.amountPaid = amountPaid; }

    public ReceivableStatus getStatus() { return status; }
    public void setStatus(ReceivableStatus status) { this.status = status; }
}
