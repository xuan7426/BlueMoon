package com.bluemoon.resident.repository;

import com.bluemoon.resident.entity.ApartmentResident;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ApartmentResidentRepository extends JpaRepository<ApartmentResident, Long> {

    @Query("select l from ApartmentResident l join fetch l.apartment "
            + "where l.resident.id = :residentId and l.endDate is null")
    Optional<ApartmentResident> findCurrentByResidentId(@Param("residentId") Long residentId);

    @Query("select l from ApartmentResident l join fetch l.apartment "
            + "where l.resident.id in :ids and l.endDate is null")
    List<ApartmentResident> findCurrentByResidentIds(@Param("ids") Collection<Long> ids);

    @Query("select l from ApartmentResident l join fetch l.apartment "
            + "where l.resident.id = :residentId order by l.startDate desc, l.id desc")
    List<ApartmentResident> findHistoryByResidentId(@Param("residentId") Long residentId);

    @Query("select l from ApartmentResident l join fetch l.resident "
            + "where l.apartment.id = :apartmentId and l.endDate is null "
            + "order by l.headOfHousehold desc, l.startDate asc, l.id asc")
    List<ApartmentResident> findCurrentMembers(@Param("apartmentId") Long apartmentId);

    @Query("select l from ApartmentResident l join fetch l.resident "
            + "where l.apartment.id = :apartmentId and l.endDate is null and l.headOfHousehold = true")
    Optional<ApartmentResident> findCurrentHead(@Param("apartmentId") Long apartmentId);

    @Query("select l from ApartmentResident l join fetch l.resident "
            + "where l.apartment.id in :ids and l.endDate is null and l.headOfHousehold = true")
    List<ApartmentResident> findCurrentHeads(@Param("ids") Collection<Long> ids);

    // Mỗi phần tử: [apartmentId, số thành viên hiện tại]
    @Query("select l.apartment.id, count(l) from ApartmentResident l "
            + "where l.apartment.id in :ids and l.endDate is null group by l.apartment.id")
    List<Object[]> countCurrentMembers(@Param("ids") Collection<Long> ids);

    long countByApartment_IdAndEndDateIsNull(Long apartmentId);

    boolean existsByApartment_Id(Long apartmentId);

    boolean existsByApartment_IdAndEndDateIsNull(Long apartmentId);

    boolean existsByResident_Id(Long residentId);
}
