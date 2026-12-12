
package com.bluemoon.statistics;

import com.bluemoon.contribution.repository.ContributionRepository;
import com.bluemoon.statistics.dto.response.OverviewStatisticsResponse;
import com.bluemoon.statistics.repository.StatisticsRepository;
import com.bluemoon.statistics.service.StatisticsService;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.when;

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

    @Test
    void overviewMapsAggregateProjectionRow() {

        Object[] aggregate = {
                new BigDecimal("1000.00"),
                new BigDecimal("650.00"),
                10L,
                4L,
                2L,
                4L
        };

        when(statistics.overview(
                isNull(),
                isNull(),
                isNull(),
                isNull(),
                isNull()
        )).thenReturn(List.<Object[]>of(aggregate));

        OverviewStatisticsResponse result =
                service.overview(null, null, null, null, null);

        assertEquals(
                new BigDecimal("1000.00"),
                result.totalDue()
        );

        assertEquals(
                new BigDecimal("650.00"),
                result.totalCollected()
        );

        assertEquals(
                new BigDecimal("350.00"),
                result.totalOutstanding()
        );

        assertEquals(
                new BigDecimal("65.00"),
                result.collectionRate()
        );

        assertEquals(10, result.receivableCount());
        assertEquals(4, result.paidCount());
        assertEquals(2, result.partiallyPaidCount());
        assertEquals(4, result.unpaidCount());
    }

    @Test
    void overviewReturnsZeroValuesWhenAggregateResultIsEmpty() {

        when(statistics.overview(
                isNull(),
                isNull(),
                isNull(),
                isNull(),
                isNull()
        )).thenReturn(List.of());

        OverviewStatisticsResponse result =
                service.overview(null, null, null, null, null);

        assertEquals(BigDecimal.ZERO, result.totalDue());
        assertEquals(BigDecimal.ZERO, result.totalCollected());
        assertEquals(BigDecimal.ZERO, result.totalOutstanding());
        assertEquals(BigDecimal.ZERO, result.collectionRate());
        assertEquals(0, result.receivableCount());
    }
}
