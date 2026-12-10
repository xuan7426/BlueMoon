package com.example.demo.fee.repository;

import com.example.demo.fee.entity.FeeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FeeTypeRepository extends JpaRepository<FeeType, Long> {

    boolean existsByCode(String code);

    Optional<FeeType> findByCode(String code);

    @Query("""
            SELECT fee
            FROM FeeType fee
            WHERE (:code IS NULL OR LOWER(fee.code) LIKE LOWER(CONCAT('%', :code, '%')))
              AND (:name IS NULL OR LOWER(fee.name) LIKE LOWER(CONCAT('%', :name, '%')))
              AND (:category IS NULL OR fee.category = :category)
              AND (:status IS NULL OR fee.status = :status)
              AND (:mandatory IS NULL OR fee.mandatory = :mandatory)
            ORDER BY fee.id DESC
            """)
    List<FeeType> search(
            @Param("code") String code,
            @Param("name") String name,
            @Param("category") String category,
            @Param("status") String status,
            @Param("mandatory") Boolean mandatory
    );
}
