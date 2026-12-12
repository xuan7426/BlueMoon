package com.bluemoon.fee.repository;

import com.bluemoon.fee.entity.FeeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public interface FeeTypeRepository extends
        JpaRepository<FeeType, Long>,
        JpaSpecificationExecutor<FeeType> {

    boolean existsByCode(String code);

    Optional<FeeType> findByCode(String code);
}
