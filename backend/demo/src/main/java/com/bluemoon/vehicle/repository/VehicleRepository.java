package com.bluemoon.vehicle.repository;
import com.bluemoon.vehicle.entity.Vehicle;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
import java.util.stream.Collectors;
public interface VehicleRepository extends JpaRepository<Vehicle,Long>{
 default List<Vehicle> search(String q,String type,String status){
  String query=q==null?null:q.toLowerCase(Locale.ROOT);
  return findAll().stream().filter(v->query==null || contains(v.getPlate(),query) || contains(v.getCode(),query) || contains(v.getBrand(),query) || contains(v.getApartment().getCode(),query) || (v.getOwner()!=null && contains(v.getOwner().getFullName(),query)))
   .filter(v->type==null || type.equals(v.getType())).filter(v->status==null || status.equals(v.getStatus())).sorted(Comparator.comparing(Vehicle::getId).reversed()).collect(Collectors.toList());
 }
 private static boolean contains(String value,String query){return value!=null&&value.toLowerCase(Locale.ROOT).contains(query);}
 boolean existsByPlateIgnoreCase(String plate); boolean existsByPlateIgnoreCaseAndIdNot(String plate,Long id);
}
