package com.bluemoon.common;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import java.time.OffsetDateTime;

/**
 * Lớp nền cho Entity có cặp cột ngay_tao / ngay_cap_nhat (TIMESTAMPTZ).
 * Các bảng chỉ có ngay_tao (cu_dan_can_ho, bien_dong_nhan_khau) tự khai báo cột riêng.
 */
@MappedSuperclass
public abstract class AuditableEntity {

    @Column(name = "ngay_tao", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "ngay_cap_nhat", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        OffsetDateTime now = OffsetDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = OffsetDateTime.now();
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }
}
