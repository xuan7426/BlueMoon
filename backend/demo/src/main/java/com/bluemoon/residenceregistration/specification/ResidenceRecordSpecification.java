package com.bluemoon.residenceregistration.specification;

import com.bluemoon.resident.entity.ApartmentResident;
import com.bluemoon.residenceregistration.entity.ResidenceRecord;
import com.bluemoon.residenceregistration.entity.ResidenceRecordStatus;
import com.bluemoon.residenceregistration.entity.ResidenceType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class ResidenceRecordSpecification {

    private ResidenceRecordSpecification() {
    }

    /*
      apartmentId lọc theo căn hộ mà cư dân đang cư trú. from/to lọc hồ sơ có khoảng thời gian
      giao với [from, to]; hồ sơ không có ngày kết thúc được xem là kéo dài vô hạn.
    */
    public static Specification<ResidenceRecord> search(Long residentId, Long apartmentId, ResidenceType type, ResidenceRecordStatus status, LocalDate from, LocalDate to) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (residentId != null) {
                predicates.add(cb.equal(root.get("resident").get("id"), residentId));
            }
            if (type != null) {
                predicates.add(cb.equal(root.get("type"), type));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.<LocalDate>get("startDate"), to));
            }
            if (from != null) {
                predicates.add(cb.or(
                        cb.isNull(root.get("endDate")),
                        cb.greaterThanOrEqualTo(root.<LocalDate>get("endDate"), from)));
            }
            if (apartmentId != null) {
                Subquery<Long> sub = query.subquery(Long.class);
                Root<ApartmentResident> link = sub.from(ApartmentResident.class);
                sub.select(link.<Long>get("id")).where(
                        cb.equal(link.get("resident"), root.get("resident")),
                        cb.isNull(link.get("endDate")),
                        cb.equal(link.get("apartment").get("id"), apartmentId));
                predicates.add(cb.exists(sub));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
