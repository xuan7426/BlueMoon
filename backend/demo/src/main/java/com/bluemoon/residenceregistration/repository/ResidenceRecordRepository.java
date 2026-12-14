package com.bluemoon.residenceregistration.repository;

import com.bluemoon.residenceregistration.entity.ResidenceRecord;
import com.bluemoon.residenceregistration.entity.ResidenceType;
import java.time.LocalDate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ResidenceRecordRepository extends JpaRepository<ResidenceRecord, Long>, JpaSpecificationExecutor<ResidenceRecord> {

    boolean existsByResident_Id(Long residentId);

    // Có hồ sơ ACTIVE cùng cư dân + cùng loại chồng lấn khoảng [start, end] không.
    // Hồ sơ không có ngày kết thúc được xem là kéo dài vô hạn, tham số end luôn khác null
    // (Service truyền 9999-12-31 khi để trống) và excludeId truyền -1 khi tạo mới,
    // tránh tham số null kiểu "? is null" gây lỗi suy luận kiểu trên PostgreSQL.
    @Query("select count(r) > 0 from ResidenceRecord r "
            + "where r.resident.id = :residentId and r.type = :type "
            + "and r.status = com.bluemoon.residenceregistration.entity.ResidenceRecordStatus.ACTIVE "
            + "and r.id <> :excludeId and r.startDate <= :end "
            + "and (r.endDate is null or r.endDate >= :start)")
    boolean existsOverlap(@Param("residentId") Long residentId,
                          @Param("type") ResidenceType type,
                          @Param("start") LocalDate start,
                          @Param("end") LocalDate end,
                          @Param("excludeId") Long excludeId);

    @Override
    @EntityGraph(attributePaths = {"resident"})
    Page<ResidenceRecord> findAll(Specification<ResidenceRecord> spec, Pageable pageable);
}
