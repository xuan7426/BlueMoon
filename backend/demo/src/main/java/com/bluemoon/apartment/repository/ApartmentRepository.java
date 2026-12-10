package com.bluemoon.apartment.repository;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.apartment.entity.ApartmentStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ApartmentRepository extends JpaRepository<Apartment, Long>, JpaSpecificationExecutor<Apartment> {

    Optional<Apartment> findByCode(String code);

    boolean existsByCode(String code);

    List<Apartment> findByStatusOrderByCodeAsc(ApartmentStatus status);
}
