
package com.bluemoon.contribution.service;

import com.bluemoon.apartment.entity.ApartmentStatus;
import com.bluemoon.apartment.repository.ApartmentRepository;
import com.bluemoon.auth.repository.AdminUserRepository;
import com.bluemoon.common.NotFoundException;
import com.bluemoon.contribution.dto.request.CreateContributionRequest;
import com.bluemoon.contribution.dto.request.CreateContributionCampaignRequest;
import com.bluemoon.contribution.dto.request.UpdateContributionCampaignRequest;
import com.bluemoon.contribution.dto.response.ContributionCampaignResponse;
import com.bluemoon.contribution.dto.response.ContributionResponse;
import com.bluemoon.contribution.entity.*;
import com.bluemoon.contribution.repository.ContributionCampaignRepository;
import com.bluemoon.contribution.repository.ContributionRepository;
import com.bluemoon.security.CurrentUser;
import com.bluemoon.common.BusinessException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ContributionService {

    private final ContributionRepository contributions;
    private final ContributionCampaignRepository campaigns;
    private final ApartmentRepository apartments;
    private final AdminUserRepository admins;
    private final CurrentUser currentUser;

    public ContributionService(
            ContributionRepository contributions,
            ContributionCampaignRepository campaigns,
            ApartmentRepository apartments,
            AdminUserRepository admins,
            CurrentUser currentUser) {

        this.contributions = contributions;
        this.campaigns = campaigns;
        this.apartments = apartments;
        this.admins = admins;
        this.currentUser = currentUser;
    }

    public ContributionCampaignResponse createCampaign(
            CreateContributionCampaignRequest req) {

        validateRange(req.startDate(), req.endDate());

        ContributionCampaign campaign = new ContributionCampaign();
        campaign.setCode("CT-" + UUID.randomUUID()
                .toString().substring(0, 12).toUpperCase(Locale.ROOT));
        campaign.setName(req.name().trim());
        campaign.setSuggestedAmount(req.suggestedAmount());
        campaign.setStartDate(req.startDate());
        campaign.setEndDate(req.endDate());
        campaign.setDescription(
                req.description() == null || req.description().isBlank()
                        ? null : req.description().trim());
        campaign.setStatus("OPEN");

        ContributionCampaign saved = campaigns.save(campaign);

        return new ContributionCampaignResponse(
                saved.getId(),
                saved.getCode(),
                saved.getName(),
                saved.getSuggestedAmount(),
                saved.getStartDate(),
                saved.getEndDate(),
                saved.getDescription(),
                saved.getStatus(),
                BigDecimal.ZERO,
                0L
        );
    }

    public ContributionCampaignResponse updateCampaign(
            Long campaignId,
            UpdateContributionCampaignRequest req) {

        ContributionCampaign campaign = campaigns.findById(campaignId)
                .orElseThrow(() -> new NotFoundException(
                        "Không tìm thấy chương trình đóng góp"));

        campaign.setName(req.name().trim());
        campaign.setSuggestedAmount(req.suggestedAmount());
        campaign.setStatus(req.status());

        campaigns.save(campaign);

        return this.campaigns(null, null, null, null).stream()
                .filter(item -> item.id().equals(campaignId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException(
                        "Không thể tải lại chương trình vừa cập nhật"));
    }

    public ContributionResponse create(CreateContributionRequest req) {
        var campaign = campaigns.findById(req.campaignId())
                .orElseThrow(() -> new NotFoundException(
                        "Không tìm thấy chương trình đóng góp"));

        var apartment = apartments.findById(req.apartmentId())
                .orElseThrow(() -> new NotFoundException(
                        "Không tìm thấy căn hộ"));

        if (apartment.getStatus() != ApartmentStatus.ACTIVE) {
            throw BusinessException.badRequest(
                    "Chỉ ghi nhận đóng góp cho căn hộ đang hoạt động");
        }

        if (!"OPEN".equals(campaign.getStatus())) {
            throw BusinessException.badRequest(
                    "Chương trình đóng góp chưa mở hoặc đã kết thúc");
        }

        if (req.contributionDate().isBefore(campaign.getStartDate())
                || (campaign.getEndDate() != null
                && req.contributionDate().isAfter(campaign.getEndDate()))) {
            throw BusinessException.badRequest(
                    "Ngày đóng góp nằm ngoài thời gian vận động");
        }

        var admin = admins.findById(currentUser.adminId())
                .orElseThrow(() -> new NotFoundException(
                        "Không tìm thấy tài khoản Admin đang thực hiện"));

        Contribution c = new Contribution();
        c.setCampaign(campaign);
        c.setApartment(apartment);
        c.setRecordedBy(admin);
        c.setCode("DG-" + UUID.randomUUID()
                .toString().substring(0, 12).toUpperCase());
        c.setAmount(req.amount());
        c.setContributionDate(req.contributionDate().atStartOfDay());
        c.setMethod(req.method());
        c.setNote(req.note());
        c.setStatus(ContributionStatus.CONFIRMED);

        return map(contributions.save(c));
    }

    @Transactional(readOnly = true)
    public List<ContributionResponse> search(
            Long campaignId,
            Long apartmentId,
            LocalDate from,
            LocalDate to,
            ContributionStatus status) {

        validateRange(from, to);

        return contributions.search(
                campaignId,
                apartmentId,
                from == null ? null : from.atStartOfDay(),
                to == null ? null : to.plusDays(1).atStartOfDay(),
                status
        ).stream().map(this::map).toList();
    }

    @Transactional(readOnly = true)
    public List<ContributionCampaignResponse> campaigns(
            String keyword,
            String status,
            LocalDate from,
            LocalDate to) {

        validateRange(from, to);

        String q = keyword == null
                ? ""
                : keyword.trim().toLowerCase(Locale.ROOT);

        // Chuẩn hóa khoảng ngày để PostgreSQL luôn nhận được
        // tham số có kiểu timestamp cụ thể, không truyền null.
        LocalDateTime fromDate = from == null
                ? LocalDateTime.of(1, 1, 1, 0, 0)
                : from.atStartOfDay();

        LocalDateTime toDate = to == null
                ? LocalDateTime.of(10000, 1, 1, 0, 0)
                : to.plusDays(1).atStartOfDay();

        Map<Long, Object[]> aggregates =
                contributions.statisticsByCampaign(fromDate, toDate)
                        .stream()
                        .collect(Collectors.toMap(
                                r -> ((Number) r[0]).longValue(),
                                r -> r
                        ));

        return campaigns.findAllByOrderByStartDateDescIdDesc().stream()
                .filter(c -> q.isEmpty()
                        || c.getCode().toLowerCase(Locale.ROOT).contains(q)
                        || c.getName().toLowerCase(Locale.ROOT).contains(q))
                .filter(c -> status == null
                        || status.isBlank()
                        || status.equals(c.getStatus()))
                .filter(c -> from == null
                        || !c.getStartDate().isBefore(from))
                .filter(c -> to == null
                        || c.getEndDate() == null
                        || !c.getEndDate().isAfter(to))
                .map(c -> new ContributionCampaignResponse(
                        c.getId(),
                        c.getCode(),
                        c.getName(),
                        c.getSuggestedAmount(),
                        c.getStartDate(),
                        c.getEndDate(),
                        c.getDescription(),
                        c.getStatus(),
                        amount(aggregates.get(c.getId()), 1),
                        count(aggregates.get(c.getId()), 2)
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> campaignOverview(
            String keyword,
            String status,
            LocalDate from,
            LocalDate to) {

        List<ContributionCampaignResponse> list =
                campaigns(keyword, status, from, to);

        return Map.of(
                "totalPrograms", list.size(),
                "totalTargetAmount",
                list.stream()
                        .map(ContributionCampaignResponse::targetAmount)
                        .filter(Objects::nonNull)
                        .reduce(BigDecimal.ZERO, BigDecimal::add),
                "totalReceivedAmount",
                list.stream()
                        .map(ContributionCampaignResponse::receivedAmount)
                        .reduce(BigDecimal.ZERO, BigDecimal::add),
                "totalContributionCount",
                list.stream()
                        .mapToLong(ContributionCampaignResponse::contributionCount)
                        .sum()
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> campaignDetail(Long id) {
        var campaign = campaigns.findById(id)
                .orElseThrow(() -> new NotFoundException(
                        "Không tìm thấy chương trình đóng góp"));

        var records = contributions
                .findByCampaign_IdAndStatusOrderByContributionDateDescIdDesc(
                        id,
                        ContributionStatus.CONFIRMED
                )
                .stream()
                .map(this::map)
                .toList();

        var campaignResponse = campaigns(null, null, null, null).stream()
                .filter(c -> c.id().equals(id))
                .findFirst()
                .orElseThrow();

        return Map.of(
                "program", campaignResponse,
                "records", records
        );
    }

    private ContributionResponse map(Contribution c) {
        return new ContributionResponse(
                c.getId(),
                c.getCode(),
                c.getCampaign().getId(),
                c.getCampaign().getCode(),
                c.getCampaign().getName(),
                c.getApartment().getId(),
                c.getApartment().getCode(),
                c.getAmount(),
                c.getContributionDateTime().toLocalDate(),
                c.getMethod().name(),
                c.getStatus().name(),
                c.getRecordedBy() == null
                        ? null
                        : c.getRecordedBy().getUsername(),
                c.getNote()
        );
    }

    private BigDecimal amount(Object[] row, int index) {
        return row == null || row[index] == null
                ? BigDecimal.ZERO
                : (BigDecimal) row[index];
    }

    private long count(Object[] row, int index) {
        return row == null || row[index] == null
                ? 0L
                : ((Number) row[index]).longValue();
    }

    private void validateRange(LocalDate from, LocalDate to) {
        if (from != null && to != null && to.isBefore(from)) {
            throw BusinessException.badRequest(
                    "Khoảng ngày không hợp lệ");
        }
    }
}
