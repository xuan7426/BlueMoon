package com.bluemoon.payment.repository;

import com.bluemoon.payment.entity.Payment;
import com.bluemoon.payment.entity.PaymentStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Fetch;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Dynamic payment search.
 *
 * Optional filters are added only when they have values. This avoids sending
 * untyped NULL parameters to PostgreSQL for expressions such as "? IS NULL".
 */
@Repository
public class PaymentRepositoryCustomImpl implements PaymentRepositoryCustom {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public List<Payment> search(Long receivableId,
                                Long apartmentId,
                                LocalDateTime fromDate,
                                LocalDateTime toDate,
                                PaymentStatus status) {

        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Payment> cq = cb.createQuery(Payment.class);
        Root<Payment> payment = cq.from(Payment.class);

        // Preserve the fetch graph used by the previous JPQL query.
        jakarta.persistence.criteria.Fetch<Payment, ?> receivable = payment.fetch("receivable", JoinType.INNER);
        receivable.fetch("apartment", JoinType.INNER);
        receivable.fetch("feePeriod", JoinType.INNER);
        receivable.fetch("feeType", JoinType.INNER);
        payment.fetch("recordedBy", JoinType.LEFT);

        List<Predicate> predicates = new ArrayList<>();

        if (receivableId != null) {
            predicates.add(cb.equal(
                    payment.get("receivable").get("id"), receivableId));
        }

        if (apartmentId != null) {
            predicates.add(cb.equal(
                    payment.get("receivable").get("apartment").get("id"), apartmentId));
        }

        if (fromDate != null) {
            predicates.add(cb.greaterThanOrEqualTo(
                    payment.get("paymentDate"), fromDate));
        }

        if (toDate != null) {
            predicates.add(cb.lessThan(
                    payment.get("paymentDate"), toDate));
        }

        if (status != null) {
            predicates.add(cb.equal(payment.get("status"), status));
        }

        cq.select(payment)
                .where(predicates.toArray(new Predicate[0]))
                .orderBy(
                        cb.desc(payment.get("paymentDate")),
                        cb.desc(payment.get("id"))
                );

        TypedQuery<Payment> query = entityManager.createQuery(cq);
        return query.getResultList();
    }
}
