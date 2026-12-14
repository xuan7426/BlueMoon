package com.bluemoon.contribution.repository;

import com.bluemoon.contribution.entity.ContributionCampaign;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ContributionCampaignRepository extends JpaRepository<ContributionCampaign, Long> {
    List<ContributionCampaign> findAllByOrderByStartDateDescIdDesc();
}
