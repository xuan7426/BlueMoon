package com.bluemoon.contribution;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.apartment.entity.ApartmentStatus;
import com.bluemoon.apartment.repository.ApartmentRepository;
import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.auth.repository.AdminUserRepository;
import com.bluemoon.common.BusinessException;
import com.bluemoon.common.NotFoundException;
import com.bluemoon.contribution.dto.request.CreateContributionRequest;
import com.bluemoon.contribution.entity.Contribution;
import com.bluemoon.contribution.entity.ContributionCampaign;
import com.bluemoon.contribution.entity.ContributionStatus;
import com.bluemoon.contribution.repository.ContributionCampaignRepository;
import com.bluemoon.contribution.repository.ContributionRepository;
import com.bluemoon.contribution.service.ContributionService;
import com.bluemoon.payment.entity.PaymentMethod;
import com.bluemoon.security.CurrentUser;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ContributionServiceTest {
    @Mock private ContributionRepository contributions;
    @Mock private ContributionCampaignRepository campaigns;
    @Mock private ApartmentRepository apartments;
    @Mock private AdminUserRepository admins;
    @Mock private CurrentUser currentUser;
    @InjectMocks private ContributionService service;

    private Apartment apartment;
    private ContributionCampaign campaign;
    private AdminUser admin;
    private CreateContributionRequest request;

    @BeforeEach void setUp() {
        apartment = new Apartment();
        apartment.setCode("A-101");
        apartment.setStatus(ApartmentStatus.ACTIVE);
        campaign = new ContributionCampaign();
        campaign.setCode("CT-2026");
        campaign.setName("Quy vi nguoi ngheo 2026");
        campaign.setStartDate(LocalDate.of(2026, 1, 1));
        campaign.setEndDate(LocalDate.of(2026, 12, 31));
        campaign.setStatus("OPEN");
        admin = new AdminUser();
        admin.setUsername("admin01");
        request = new CreateContributionRequest(2L, 1L, new BigDecimal("100000"),
                LocalDate.of(2026, 6, 15), PaymentMethod.CASH, "Ung ho quy");
    }

    @Test void create_whenValid_savesConfirmedContributionWithCurrentAdmin() {
        when(apartments.findById(1L)).thenReturn(Optional.of(apartment));
        when(campaigns.findById(2L)).thenReturn(Optional.of(campaign));
        when(currentUser.adminId()).thenReturn(99L);
        when(admins.findById(99L)).thenReturn(Optional.of(admin));
        when(contributions.save(any(Contribution.class))).thenAnswer(inv -> inv.getArgument(0));
        service.create(request);
        ArgumentCaptor<Contribution> captor = ArgumentCaptor.forClass(Contribution.class);
        verify(contributions).save(captor.capture());
        Contribution saved = captor.getValue();
        assertEquals(ContributionStatus.CONFIRMED, saved.getStatus());
        assertSame(admin, saved.getRecordedBy());
        assertEquals(new BigDecimal("100000"), saved.getAmount());
        assertEquals(apartment, saved.getApartment());
        assertEquals(campaign, saved.getCampaign());
    }

    @Test void create_whenCurrentAdminDoesNotExist_throwsAndDoesNotSave() {
        when(apartments.findById(1L)).thenReturn(Optional.of(apartment));
        when(campaigns.findById(2L)).thenReturn(Optional.of(campaign));
        when(currentUser.adminId()).thenReturn(99L);
        when(admins.findById(99L)).thenReturn(Optional.empty());
        assertThrows(NotFoundException.class, () -> service.create(request));
        verify(contributions, never()).save(any(Contribution.class));
    }

    @Test void create_whenNoAuthenticatedAdmin_doesNotSwallowAuthenticationError() {
        when(apartments.findById(1L)).thenReturn(Optional.of(apartment));
        when(campaigns.findById(2L)).thenReturn(Optional.of(campaign));
        when(currentUser.adminId()).thenThrow(new BusinessException(
                org.springframework.http.HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Chưa đăng nhập"));
        assertThrows(BusinessException.class, () -> service.create(request));
        verify(contributions, never()).save(any(Contribution.class));
    }
}
