package com.bluemoon.utility.repository;

import com.bluemoon.utility.entity.UtilityServiceType;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UtilityServiceTypeRepository
        extends JpaRepository<UtilityServiceType, Long> {

    List<UtilityServiceType> findByStatusOrderByNameAsc(String status);

    boolean existsByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCaseAndIdNot(String code, Long id);
}
