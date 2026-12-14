package com.bluemoon.apartment.specification;

import static com.bluemoon.common.SpecUtils.ESCAPE;
import static com.bluemoon.common.SpecUtils.contains;
import static com.bluemoon.common.SpecUtils.hasText;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.apartment.entity.ApartmentStatus;
import com.bluemoon.resident.entity.ApartmentResident;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

/** Tìm kiếm động căn hộ (UC09): mã/số căn, tầng, trạng thái, loại, tên chủ hộ hiện tại. */
public final class ApartmentSpecification {

    private ApartmentSpecification() {
    }

    public static Specification<Apartment> search(
            String keyword, Integer floor, ApartmentStatus status, String type, String headName) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (hasText(keyword)) {
                String pattern = contains(keyword);
                predicates.add(cb.or(
                        cb.like(cb.lower(root.<String>get("code")), pattern, ESCAPE),
                        cb.like(cb.lower(root.<String>get("unitNumber")), pattern, ESCAPE)));
            }
            if (floor != null) {
                predicates.add(cb.equal(root.get("floor"), floor));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (hasText(type)) {
                predicates.add(cb.like(cb.lower(root.<String>get("type")), contains(type), ESCAPE));
            }
            if (hasText(headName)) {
                Subquery<Long> sub = query.subquery(Long.class);
                Root<ApartmentResident> link = sub.from(ApartmentResident.class);
                sub.select(link.<Long>get("id")).where(
                        cb.equal(link.get("apartment"), root),
                        cb.isNull(link.get("endDate")),
                        cb.isTrue(link.<Boolean>get("headOfHousehold")),
                        cb.like(cb.lower(link.get("resident").<String>get("fullName")),
                                contains(headName), ESCAPE));
                predicates.add(cb.exists(sub));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
