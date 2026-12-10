package com.bluemoon.contribution.entity;
import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.collection.entity.FeePeriod;
import com.bluemoon.fee.entity.FeeType;
import com.bluemoon.payment.entity.PaymentMethod;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
@Entity @Table(name="dong_gop_tu_nguyen")
public class Contribution {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) @Column(name="dong_gop_id") private Long id;
 @Column(name="ma_dong_gop",nullable=false,unique=true,length=40) private String code;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="can_ho_id",nullable=false) private Apartment apartment;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="ky_thu_id",nullable=false) private FeePeriod feePeriod;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="loai_khoan_thu_id",nullable=false) private FeeType feeType;
 @Column(name="so_tien_thuc_nhan",nullable=false,precision=15,scale=2) private BigDecimal amount;
 @Column(name="ngay_dong_gop",nullable=false) private LocalDate contributionDate;
 @Enumerated(EnumType.STRING) @Column(name="phuong_thuc",nullable=false,length=30) private PaymentMethod method;
 @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="admin_id") private AdminUser recordedBy;
 @Column(name="ghi_chu",length=500) private String note;
 @Column(name="ngay_tao",nullable=false,updatable=false) private OffsetDateTime createdAt;
 @PrePersist void onCreate(){if(createdAt==null)createdAt=OffsetDateTime.now();}
 public Long getId(){return id;} public String getCode(){return code;} public void setCode(String v){code=v;} public Apartment getApartment(){return apartment;} public void setApartment(Apartment v){apartment=v;} public FeePeriod getFeePeriod(){return feePeriod;} public void setFeePeriod(FeePeriod v){feePeriod=v;} public FeeType getFeeType(){return feeType;} public void setFeeType(FeeType v){feeType=v;} public BigDecimal getAmount(){return amount;} public void setAmount(BigDecimal v){amount=v;} public LocalDate getContributionDate(){return contributionDate;} public void setContributionDate(LocalDate v){contributionDate=v;} public PaymentMethod getMethod(){return method;} public void setMethod(PaymentMethod v){method=v;} public AdminUser getRecordedBy(){return recordedBy;} public void setRecordedBy(AdminUser v){recordedBy=v;} public String getNote(){return note;} public void setNote(String v){note=v;}
}
