package com.bluemoon.statistics;

import com.bluemoon.contribution.repository.ContributionRepository;
import com.bluemoon.statistics.repository.StatisticsRepository;
import com.bluemoon.statistics.service.StatisticsService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertNotNull;

@ExtendWith(MockitoExtension.class)
class StatisticsServiceTest {

    @Mock
    private StatisticsRepository statistics;

    @Mock
    private ContributionRepository contributions;

    @InjectMocks
    private StatisticsService service;

    @Test
    void serviceCanBeConstructedWithItsDependencies() {
        assertNotNull(service);
    }
}