package com.bluemoon.succession.entity;

import com.bluemoon.auth.entity.AdminUser;
import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "root_admin_transfer_history")
public class RootAdminTransferHistory {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) @Column(name = "transfer_id") private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "from_admin_id", nullable = false) private AdminUser fromAdmin;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "to_admin_id", nullable = false) private AdminUser toAdmin;
    @Column(name = "trigger_type", nullable = false, length = 30) private String triggerType;
    @Column(nullable = false, columnDefinition = "TEXT") private String reason;
    @Column(name = "transferred_at", nullable = false) private OffsetDateTime transferredAt;
    @PrePersist void create(){if(transferredAt==null) transferredAt=OffsetDateTime.now();}
    public Long getId(){return id;} public AdminUser getFromAdmin(){return fromAdmin;} public void setFromAdmin(AdminUser v){fromAdmin=v;}
    public AdminUser getToAdmin(){return toAdmin;} public void setToAdmin(AdminUser v){toAdmin=v;}
    public String getTriggerType(){return triggerType;} public void setTriggerType(String v){triggerType=v;}
    public String getReason(){return reason;} public void setReason(String v){reason=v;}
    public OffsetDateTime getTransferredAt(){return transferredAt;}
}
