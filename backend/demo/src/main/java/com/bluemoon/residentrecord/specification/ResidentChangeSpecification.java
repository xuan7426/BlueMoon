package com.bluemoon.residentrecord.specification;

import com.bluemoon.residentrecord.entity.ResidentChange;
import com.bluemoon.residentrecord.entity.ResidentChangeType;
import jakarta.persistence.criteria.Predicate;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class ResidentChangeSpecification {

    private ResidentChangeSpecification() {
    }

    public static Specification<ResidentChange> search(
            Long residentId, Long apartmentId, ResidentChangeType type, LocalDate from, LocalDate to) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (residentId != null) {
                predicates.add(cb.equal(root.get("resident").get("id"), residentId));
            }
            if (apartmentId != null) {
                predicates.add(cb.equal(root.get("apartment").get("id"), apartmentId));
            }
            if (type != null) {
                predicates.add(cb.equal(root.get("type"), type));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<LocalDate>get("occurredOn"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.<LocalDate>get("occurredOn"), to));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
