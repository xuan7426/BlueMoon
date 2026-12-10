package com.bluemoon.residentrecord.repository;

import com.bluemoon.residentrecord.entity.ResidentChange;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ResidentChangeRepository
        extends JpaRepository<ResidentChange, Long>, JpaSpecificationExecutor<ResidentChange> {

    boolean existsByResident_Id(Long residentId);

    boolean existsByApartment_Id(Long apartmentId);

    List<ResidentChange> findTop50ByResident_IdOrderByOccurredOnDescIdDesc(Long residentId);

    @Override
    @EntityGraph(attributePaths = {"resident", "apartment"})
    Page<ResidentChange> findAll(Specification<ResidentChange> spec, Pageable pageable);
}
