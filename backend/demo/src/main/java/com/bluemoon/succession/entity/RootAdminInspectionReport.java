package com.bluemoon.succession.entity;

import com.bluemoon.auth.entity.AdminUser;
import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "root_admin_inspection_report")
public class RootAdminInspectionReport {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "report_id") private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "sender_admin_id", nullable = false) private AdminUser sender;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "root_admin_id", nullable = false) private AdminUser rootAdmin;
    @Column(nullable = false, columnDefinition = "TEXT") private String content;
    @Column(nullable = false, length = 20) private String status = "PENDING";
    @Column(name = "sent_at", nullable = false) private OffsetDateTime sentAt;
    @Column(name = "confirmed_at") private OffsetDateTime confirmedAt;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "confirmed_by_admin_id") private AdminUser confirmedBy;
    @PrePersist void create() { if (sentAt == null) sentAt = OffsetDateTime.now(); }
    public Long getId(){return id;} public AdminUser getSender(){return sender;} public void setSender(AdminUser v){sender=v;}
    public AdminUser getRootAdmin(){return rootAdmin;} public void setRootAdmin(AdminUser v){rootAdmin=v;}
    public String getContent(){return content;} public void setContent(String v){content=v;}
    public String getStatus(){return status;} public void setStatus(String v){status=v;}
    public OffsetDateTime getSentAt(){return sentAt;} public OffsetDateTime getConfirmedAt(){return confirmedAt;} public void setConfirmedAt(OffsetDateTime v){confirmedAt=v;}
    public AdminUser getConfirmedBy(){return confirmedBy;} public void setConfirmedBy(AdminUser v){confirmedBy=v;}
}
