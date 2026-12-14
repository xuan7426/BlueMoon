package com.bluemoon.succession.entity;

import com.bluemoon.auth.entity.AdminUser;
import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "root_admin_succession")
public class RootAdminSuccession {
    @Id
    private Short id = 1;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "root_admin_id")
    private AdminUser rootAdmin;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "successor_admin_id")
    private AdminUser successor;

    @Column(name = "designated_at")
    private OffsetDateTime designatedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "designated_by_admin_id")
    private AdminUser designatedBy;

    @Column(name = "last_confirmed_at", nullable = false)
    private OffsetDateTime lastConfirmedAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist @PreUpdate void touch() { updatedAt = OffsetDateTime.now(); if (lastConfirmedAt == null) lastConfirmedAt = OffsetDateTime.now(); }
    public Short getId() { return id; }
    public void setId(Short id) { this.id = id; }
    public AdminUser getRootAdmin() { return rootAdmin; }
    public void setRootAdmin(AdminUser rootAdmin) { this.rootAdmin = rootAdmin; }
    public AdminUser getSuccessor() { return successor; }
    public void setSuccessor(AdminUser successor) { this.successor = successor; }
    public OffsetDateTime getDesignatedAt() { return designatedAt; }
    public void setDesignatedAt(OffsetDateTime designatedAt) { this.designatedAt = designatedAt; }
    public AdminUser getDesignatedBy() { return designatedBy; }
    public void setDesignatedBy(AdminUser designatedBy) { this.designatedBy = designatedBy; }
    public OffsetDateTime getLastConfirmedAt() { return lastConfirmedAt; }
    public void setLastConfirmedAt(OffsetDateTime lastConfirmedAt) { this.lastConfirmedAt = lastConfirmedAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
}
