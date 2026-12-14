
package com.bluemoon.contribution.repository;

import com.bluemoon.contribution.entity.Contribution;
import com.bluemoon.contribution.entity.ContributionStatus;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ContributionRepository extends JpaRepository<Contribution, Long> {

    @Query("""
        select c from Contribution c
        join fetch c.campaign
        join fetch c.apartment
        left join fetch c.recordedBy
        where (:campaignId is null or c.campaign.id = :campaignId)
          and (:apartmentId is null or c.apartment.id = :apartmentId)
          and (:fromDate is null or c.contributionDate >= :fromDate)
          and (:toDate is null or c.contributionDate < :toDate)
          and (:status is null or c.status = :status)
        order by c.contributionDate desc, c.id desc
        """)
    List<Contribution> search(
            @Param("campaignId") Long campaignId,
            @Param("apartmentId") Long apartmentId,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            @Param("status") ContributionStatus status
    );

    /**
     * Thống kê đóng góp theo chương trình.
     * Khoảng ngày phải được chuẩn hóa trước khi gọi Repository,
     * không truyền null vào hai tham số ngày.
     */
    @Query("""
        select c.campaign.id,
               coalesce(sum(c.amount), 0),
               count(c.id),
               count(distinct c.apartment.id)
        from Contribution c
        where c.status = com.bluemoon.contribution.entity.ContributionStatus.CONFIRMED
          and c.contributionDate >= :fromDate
          and c.contributionDate < :toDate
        group by c.campaign.id
        """)
    List<Object[]> statisticsByCampaign(
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate
    );

    /**
     * Thống kê tổng tiền đóng góp theo căn hộ.
     * Khoảng ngày phải được chuẩn hóa trước khi gọi Repository,
     * không truyền null vào hai tham số ngày.
     */
    @Query("""
        select c.apartment.id,
               c.apartment.code,
               sum(c.amount)
        from Contribution c
        where c.status = com.bluemoon.contribution.entity.ContributionStatus.CONFIRMED
          and c.contributionDate >= :fromDate
          and c.contributionDate < :toDate
        group by c.apartment.id, c.apartment.code
        order by c.apartment.code
        """)
    List<Object[]> statisticsByApartment(
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate
    );

    List<Contribution> findByCampaign_IdAndStatusOrderByContributionDateDescIdDesc(
            Long campaignId,
            ContributionStatus status
    );
}
