package com.bluemoon.resident.specification;

import static com.bluemoon.common.SpecUtils.ESCAPE;
import static com.bluemoon.common.SpecUtils.contains;
import static com.bluemoon.common.SpecUtils.hasText;

import com.bluemoon.resident.entity.ApartmentResident;
import com.bluemoon.resident.entity.Resident;
import com.bluemoon.resident.entity.ResidentStatus;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

// Tìm kiếm cư dân/nhân khẩu (UC28): họ tên, CCCD, mã căn hộ, tầng, trạng thái cư trú
public final class ResidentSpecification {

    private ResidentSpecification() {
    }

    public static Specification<Resident> search(
            String keyword, String nationalId, String apartmentCode, Integer floor, ResidentStatus status) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (hasText(keyword)) {
                predicates.add(cb.like(cb.lower(root.<String>get("fullName")), contains(keyword), ESCAPE));
            }
            if (hasText(nationalId)) {
                predicates.add(cb.like(root.<String>get("nationalId"), contains(nationalId), ESCAPE));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (hasText(apartmentCode) || floor != null) {
                Subquery<Long> sub = query.subquery(Long.class);
                Root<ApartmentResident> link = sub.from(ApartmentResident.class);
                List<Predicate> inner = new ArrayList<>();
                inner.add(cb.equal(link.get("resident"), root));
                inner.add(cb.isNull(link.get("endDate")));
                if (hasText(apartmentCode)) {
                    inner.add(cb.like(cb.lower(link.get("apartment").<String>get("code")),
                            contains(apartmentCode), ESCAPE));
                }
                if (floor != null) {
                    inner.add(cb.equal(link.get("apartment").get("floor"), floor));
                }
                sub.select(link.<Long>get("id")).where(inner.toArray(new Predicate[0]));
                predicates.add(cb.exists(sub));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
