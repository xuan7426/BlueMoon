package com.bluemoon.vehicle.entity;
import com.bluemoon.apartment.entity.Apartment; import com.bluemoon.resident.entity.Resident;
import jakarta.persistence.*; import java.time.LocalDate;
@Entity @Table(name="phuong_tien")
public class Vehicle {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) @Column(name="phuong_tien_id") private Long id;
 @Column(name="ma_phuong_tien",nullable=false,unique=true,length=20) private String code;
 @Column(name="bien_so",nullable=false,unique=true,length=20) private String plate;
 @Column(name="loai_xe",nullable=false,length=20) private String type;
 @Column(name="hang_xe",length=80) private String brand; @Column(name="mau_xe",length=40) private String color;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="can_ho_id",nullable=false) private Apartment apartment;
 @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="chu_phuong_tien_id") private Resident owner;
 @Column(name="ngay_dang_ky",nullable=false) private LocalDate registeredAt;
 @Column(name="trang_thai",nullable=false,length=20) private String status="ACTIVE";
 public Long getId(){return id;} public String getCode(){return code;} public void setCode(String v){code=v;} public String getPlate(){return plate;} public void setPlate(String v){plate=v;} public String getType(){return type;} public void setType(String v){type=v;} public String getBrand(){return brand;} public void setBrand(String v){brand=v;} public String getColor(){return color;} public void setColor(String v){color=v;} public Apartment getApartment(){return apartment;} public void setApartment(Apartment v){apartment=v;} public Resident getOwner(){return owner;} public void setOwner(Resident v){owner=v;} public LocalDate getRegisteredAt(){return registeredAt;} public void setRegisteredAt(LocalDate v){registeredAt=v;} public String getStatus(){return status;} public void setStatus(String v){status=v;}
}
