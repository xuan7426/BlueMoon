package com.bluemoon.collection.service;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.bluemoon.collection.dto.request.CreateFeePeriodRequest;
import com.bluemoon.collection.dto.request.UpdateFeePeriodStatusRequest;
import com.bluemoon.collection.entity.FeePeriod;
import com.bluemoon.collection.entity.FeePeriodType;
import com.bluemoon.collection.repository.FeePeriodRepository;
import com.bluemoon.collection.service.FeePeriodService;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FeePeriodServiceTest {

    @Mock private FeePeriodRepository repository;
    @InjectMocks private FeePeriodService service;

    private FeePeriod samplePeriod() {
        FeePeriod period = new FeePeriod();
        period.setId(1L);
        period.setCode("KY001");
        period.setName("Ky thu thang 12");
        period.setStartDate(LocalDate.of(2026, 12, 1));
        period.setEndDate(LocalDate.of(2026, 12, 31));
        period.setPeriodType(FeePeriodType.DINH_KY);
        period.setStatus("MOI_TAO");
        return period;
    }

    @Test
    void create_success() {
        CreateFeePeriodRequest request = new CreateFeePeriodRequest(
                "KY001", "Ky thu thang 12",
                LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 31),
                FeePeriodType.DINH_KY
        );
        when(repository.existsByCode("KY001")).thenReturn(false);
        when(repository.save(any(FeePeriod.class))).thenAnswer(invocation -> {
            FeePeriod period = invocation.getArgument(0);
            period.setId(1L);
            return period;
        });

        var result = service.create(request);

        assertEquals(1L, result.id());
        assertEquals(FeePeriodType.DINH_KY, result.periodType());
        assertEquals("MOI_TAO", result.status());
    }

    @Test
    void create_invalidDate() {
        CreateFeePeriodRequest request = new CreateFeePeriodRequest(
                "KY002", "Ky thu khong hop le",
                LocalDate.of(2026, 12, 31),
                LocalDate.of(2026, 12, 1),
                FeePeriodType.DINH_KY
        );

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> service.create(request));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(repository, never()).save(any());
    }

    @Test
    void create_duplicateCode() {
        CreateFeePeriodRequest request = new CreateFeePeriodRequest(
                "KY001", "Ky thu thang 12",
                LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 31),
                FeePeriodType.DINH_KY
        );
        when(repository.existsByCode("KY001")).thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> service.create(request));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(repository, never()).save(any());
    }

    @Test
    void search_filtersByPeriodType() {
        when(repository.search(
                FeePeriodType.VAN_DONG, null, null, null))
                .thenReturn(List.of(samplePeriod()));

        service.search(FeePeriodType.VAN_DONG, null, null, null);

        verify(repository).search(FeePeriodType.VAN_DONG, null, null, null);
    }

    @Test
    void search_invalidDateRange() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.search(
                        null, null,
                        LocalDate.of(2026, 12, 31),
                        LocalDate.of(2026, 12, 1)));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(repository, never()).search(any(), any(), any(), any());
    }

    @Test
    void findById_notFound() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> service.findById(99L));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    @Test
    void updateStatus_success() {
        FeePeriod period = samplePeriod();
        when(repository.findById(1L)).thenReturn(Optional.of(period));
        when(repository.save(any(FeePeriod.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var result = service.updateStatus(
                1L, new UpdateFeePeriodStatusRequest("DANG_THU"));

        assertEquals("DANG_THU", result.status());
        assertEquals(FeePeriodType.DINH_KY, result.periodType());
    }

    @Test
    void updateStatus_invalidStatus() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.updateStatus(
                        1L, new UpdateFeePeriodStatusRequest("KHONG_HOP_LE")));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(repository, never()).findById(any());
    }
}
