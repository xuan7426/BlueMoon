package com.bluemoon.contribution.repository;
import com.bluemoon.contribution.entity.Contribution;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;import java.util.List;
public interface ContributionRepository extends JpaRepository<Contribution,Long>{
 @Query("select c from Contribution c join fetch c.apartment join fetch c.feePeriod join fetch c.feeType left join fetch c.recordedBy where (:apartmentId is null or c.apartment.id=:apartmentId) and (:periodId is null or c.feePeriod.id=:periodId) and (:feeTypeId is null or c.feeType.id=:feeTypeId) and (:fromDate is null or c.contributionDate>=:fromDate) and (:toDate is null or c.contributionDate<=:toDate) order by c.contributionDate desc,c.id desc")
 List<Contribution> search(@Param("apartmentId") Long apartmentId,@Param("periodId") Long periodId,@Param("feeTypeId") Long feeTypeId,@Param("fromDate") LocalDate fromDate,@Param("toDate") LocalDate toDate);
 @Query("select c.apartment.id,c.apartment.code,sum(c.amount) from Contribution c where c.status = com.bluemoon.contribution.entity.ContributionStatus.CONFIRMED and (:fromDate is null or c.contributionDate>=:fromDate) and (:toDate is null or c.contributionDate<=:toDate) group by c.apartment.id,c.apartment.code order by c.apartment.code")
 List<Object[]> statisticsByApartment(@Param("fromDate") LocalDate fromDate,@Param("toDate") LocalDate toDate);
}
