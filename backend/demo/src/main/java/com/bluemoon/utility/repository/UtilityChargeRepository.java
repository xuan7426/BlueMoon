package com.bluemoon.utility.repository;
import com.bluemoon.utility.entity.UtilityCharge;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
import java.util.stream.Collectors;
public interface UtilityChargeRepository extends JpaRepository<UtilityCharge,Long>{
 default List<UtilityCharge> search(Long periodId,Long serviceId,String status,String q){String query=q==null?null:q.toLowerCase(Locale.ROOT);return findAll().stream().filter(c->periodId==null||periodId.equals(c.getPeriod().getId())).filter(c->serviceId==null||serviceId.equals(c.getServiceType().getId())).filter(c->status==null||status.equals(c.getStatus())).filter(c->query==null||c.getApartment().getCode().toLowerCase(Locale.ROOT).contains(query)||c.getServiceType().getName().toLowerCase(Locale.ROOT).contains(query)).sorted(Comparator.comparing(UtilityCharge::getId)).collect(Collectors.toList());}
 boolean existsByApartment_IdAndServiceType_IdAndPeriod_Id(Long apartmentId,Long serviceId,Long periodId);
}
