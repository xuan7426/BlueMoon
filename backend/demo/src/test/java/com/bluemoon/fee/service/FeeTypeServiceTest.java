
package com.bluemoon.fee.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.ArgumentMatchers;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.bluemoon.fee.dto.request.CreateFeePriceRequest;
import com.bluemoon.fee.dto.request.CreateFeeTypeRequest;
import com.bluemoon.fee.entity.FeePrice;
import com.bluemoon.fee.entity.FeeType;
import com.bluemoon.fee.mapper.FeeTypeMapper;
import com.bluemoon.fee.repository.FeePriceRepository;
import com.bluemoon.fee.repository.FeeTypeRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FeeTypeServiceTest {

    @Mock
    private FeeTypeRepository types;

    @Mock
    private FeePriceRepository prices;

    @Mock
    private FeeTypeMapper mapper;

    @InjectMocks
    private FeeTypeService service;

    private FeeType sampleFeeType() {
        FeeType fee = new FeeType();
        fee.setId(1L);
        fee.setCode("PHI001");
        fee.setName("Phi dich vu");
        fee.setCategory("BAT_BUOC");
        fee.setCollectionCycle("HANG_THANG");
        fee.setMandatory(true);
        fee.setEffectiveFrom(LocalDate.of(2026, 12, 1));
        fee.setStatus("DANG_AP_DUNG");
        return fee;
    }

    @Test
    void create_successWithoutInitialPrice() {
        CreateFeeTypeRequest request = new CreateFeeTypeRequest(
                "PHI001", "Phi dich vu", "BAT_BUOC", "m2",
                "Theo dien tich", "HANG_THANG", true,
                LocalDate.of(2026, 12, 1)
        );

        FeeType saved = sampleFeeType();

        when(types.existsByCode("PHI001")).thenReturn(false);
        when(types.save(any(FeeType.class))).thenReturn(saved);
        when(mapper.toResponse(saved)).thenReturn(null);

        service.create(request);

        verify(types).save(any(FeeType.class));
        verify(prices, never()).save(any(FeePrice.class));
    }

    @Test
    void create_successWithInitialPrice() {
        CreateFeeTypeRequest request = new CreateFeeTypeRequest(
                "PHI001", "Phi dich vu", "BAT_BUOC", "m2",
                "Theo dien tich", "HANG_THANG", true,
                LocalDate.of(2026, 12, 1), new BigDecimal("5000")
        );

        FeeType saved = sampleFeeType();

        when(types.existsByCode("PHI001")).thenReturn(false);
        when(types.save(any(FeeType.class))).thenReturn(saved);
        when(mapper.toResponse(saved)).thenReturn(null);

        service.create(request);

        verify(prices).save(argThat(price ->
                price.getFeeType() == saved
                        && price.getAmount().compareTo(new BigDecimal("5000")) == 0
                        && price.getValidFrom().equals(LocalDate.of(2026, 12, 1))
                        && price.getValidTo() == null
        ));
    }

    @Test
    void create_duplicateCode() {
        CreateFeeTypeRequest request = new CreateFeeTypeRequest(
                "PHI001", "Phi dich vu", "BAT_BUOC", "m2",
                "Theo dien tich", "HANG_THANG", true,
                LocalDate.of(2026, 12, 1)
        );

        when(types.existsByCode("PHI001")).thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.create(request)
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(types, never()).save(any());
    }

    @Test
    void search_usesSpecificationAndReturnsResults() {
        FeeType fee = sampleFeeType();

        when(types.findAll(
                ArgumentMatchers.<Specification<FeeType>>any()
        )).thenReturn(List.of(fee));

        when(mapper.toResponse(fee)).thenReturn(null);

        List<?> result = service.search(
                " PHI ",
                " dich vu ",
                " BAT_BUOC ",
                " DANG_AP_DUNG ",
                true
        );

        assertNotNull(result);
        assertEquals(1, result.size());

        verify(types).findAll(
                ArgumentMatchers.<Specification<FeeType>>any()
        );

        verify(mapper).toResponse(fee);
    }

    @Test
    void findById_notFound() {
        when(types.findById(99L)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.findById(99L)
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    @Test
    void addPrice_invalidDate() {
        when(types.findById(1L)).thenReturn(Optional.of(sampleFeeType()));

        CreateFeePriceRequest request = new CreateFeePriceRequest(
                new BigDecimal("5000"),
                LocalDate.of(2026, 12, 31),
                LocalDate.of(2026, 12, 1)
        );

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.addPrice(1L, request)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(prices, never()).save(any());
    }

    @Test
    void addPrice_overlap() {
        when(types.findById(1L)).thenReturn(Optional.of(sampleFeeType()));

        CreateFeePriceRequest request = new CreateFeePriceRequest(
                new BigDecimal("6000"),
                LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 31)
        );

        when(prices
                .existsByFeeType_IdAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                        1L,
                        request.validTo(),
                        request.validFrom()
                ))
                .thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.addPrice(1L, request)
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(prices, never()).save(any());
    }

    @Test
    void effectivePrice_success() {
        FeeType fee = sampleFeeType();

        FeePrice price = new FeePrice();
        price.setId(10L);
        price.setFeeType(fee);
        price.setAmount(new BigDecimal("5000"));
        price.setValidFrom(LocalDate.of(2026, 12, 1));
        price.setValidTo(null);

        when(types.findById(1L)).thenReturn(Optional.of(fee));

        when(prices.findEffectivePrices(
                1L,
                LocalDate.of(2026, 12, 10)
        )).thenReturn(List.of(price));

        when(mapper.toPriceResponse(price)).thenReturn(null);

        service.effectivePrice(
                1L,
                LocalDate.of(2026, 12, 10)
        );

        verify(prices).findEffectivePrices(
                1L,
                LocalDate.of(2026, 12, 10)
        );
    }

    @Test
    void effectivePrice_notFound() {
        when(types.findById(1L)).thenReturn(Optional.of(sampleFeeType()));

        when(prices.findEffectivePrices(
                1L,
                LocalDate.of(2026, 12, 10)
        )).thenReturn(List.of());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.effectivePrice(
                        1L,
                        LocalDate.of(2026, 12, 10)
                )
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }
}
