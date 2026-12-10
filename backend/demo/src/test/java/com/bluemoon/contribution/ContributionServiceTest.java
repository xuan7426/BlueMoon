package com.bluemoon.contribution;

import com.bluemoon.apartment.repository.ApartmentRepository;
import com.bluemoon.auth.repository.AdminUserRepository;
import com.bluemoon.collection.repository.FeePeriodRepository;
import com.bluemoon.contribution.repository.ContributionRepository;
import com.bluemoon.contribution.service.ContributionService;
import com.bluemoon.fee.repository.FeeTypeRepository;
import com.bluemoon.security.CurrentUser;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertNotNull;

@ExtendWith(MockitoExtension.class)
class ContributionServiceTest {

    @Mock
    private ContributionRepository contributions;

    @Mock
    private ApartmentRepository apartments;

    @Mock
    private FeePeriodRepository periods;

    @Mock
    private FeeTypeRepository types;

    @Mock
    private AdminUserRepository admins;

    @Mock
    private CurrentUser currentUser;

    @InjectMocks
    private ContributionService service;

    @Test
    void serviceCanBeConstructedWithItsDependencies() {
        assertNotNull(service);
    }
}