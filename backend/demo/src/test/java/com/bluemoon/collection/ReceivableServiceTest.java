package com.bluemoon.collection;

import com.bluemoon.collection.service.ReceivableService;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.apartment.entity.ApartmentStatus;
import com.bluemoon.apartment.repository.ApartmentRepository;
import com.bluemoon.collection.dto.request.GenerateReceivablesRequest;
import com.bluemoon.collection.entity.FeePeriod;
import com.bluemoon.collection.entity.FeePeriodType;
import com.bluemoon.collection.repository.FeePeriodRepository;
import com.bluemoon.collection.repository.ReceivableRepository;
import com.bluemoon.fee.entity.FeePrice;
import com.bluemoon.fee.entity.FeeType;
import com.bluemoon.fee.repository.FeePriceRepository;
import com.bluemoon.fee.repository.FeeTypeRepository;
import com.bluemoon.common.BusinessException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReceivableServiceTest {
    @Mock private ReceivableRepository receivables;
    @Mock private FeePeriodRepository periods;
    @Mock private FeeTypeRepository feeTypes;
    @Mock private FeePriceRepository prices;
    @Mock private ApartmentRepository apartments;
    @InjectMocks private ReceivableService service;

    @Test
    void preview_calculatesAreaTimesEffectivePrice() {
        FeePeriod period = new FeePeriod();
        period.setId(10L);
        period.setStartDate(LocalDate.of(2026, 12, 1));
        period.setPeriodType(FeePeriodType.DINH_KY);
        period.setStatus("DANG_THU");
        period.setName("Ky thang 12");

        FeeType type = new FeeType();
        type.setId(20L);
        type.setName("Phi dich vu");
        type.setMandatory(true);
        type.setStatus("DANG_AP_DUNG");
        type.setCalculationMethod("Theo dien tich");

        Apartment apartment = new Apartment();
        apartment.setCode("A-101");
        apartment.setArea(new BigDecimal("70.00"));
        apartment.setStatus(ApartmentStatus.ACTIVE);

        FeePrice price = new FeePrice();
        price.setAmount(new BigDecimal("5000"));
        when(periods.findById(10L)).thenReturn(Optional.of(period));
        when(feeTypes.findById(20L)).thenReturn(Optional.of(type));
        when(apartments.findByStatusOrderByCodeAsc(ApartmentStatus.ACTIVE)).thenReturn(List.of(apartment));
        when(prices.findEffectivePrices(20L, period.getStartDate())).thenReturn(List.of(price));

        var result = service.preview(new GenerateReceivablesRequest(10L, 20L, null, null));

        assertEquals(new BigDecimal("350000.00"), result.items().get(0).amount());
        assertEquals(new BigDecimal("350000.00"), result.totalAmount());
    }

    @Test
    void preview_rejectsVoluntaryContributionAsReceivable() {
        FeePeriod period = new FeePeriod();
        period.setId(10L);
        period.setPeriodType(FeePeriodType.VAN_DONG);
        period.setStatus("DANG_THU");
        FeeType type = new FeeType();
        type.setId(20L);
        type.setMandatory(false);
        when(periods.findById(10L)).thenReturn(Optional.of(period));
        when(feeTypes.findById(20L)).thenReturn(Optional.of(type));

        assertThrows(BusinessException.class, () -> service.preview(
                new GenerateReceivablesRequest(10L, 20L, null, new BigDecimal("100000"))));
        verify(apartments, never()).findByStatusOrderByCodeAsc(any());
    }
    @Test
    void generate_skipsReceivablesAlreadyCreatedInsteadOfFailingWholeBatch() {
        FeePeriod period = new FeePeriod();
        period.setId(10L);
        period.setStartDate(LocalDate.of(2026, 12, 1));
        period.setPeriodType(FeePeriodType.DINH_KY);
        period.setStatus("DANG_THU");
        period.setName("Ky thang 12");

        FeeType type = new FeeType();
        type.setId(20L);
        type.setName("Phi dich vu");
        type.setMandatory(true);
        type.setStatus("DANG_AP_DUNG");
        type.setCalculationMethod("FIXED_AMOUNT");

        Apartment apartment = new Apartment();
        org.springframework.test.util.ReflectionTestUtils.setField(apartment, "id", 30L);
        apartment.setCode("A-101");
        apartment.setArea(new BigDecimal("70.00"));
        apartment.setStatus(ApartmentStatus.ACTIVE);

        FeePrice price = new FeePrice();
        price.setAmount(new BigDecimal("100000"));
        when(periods.findById(10L)).thenReturn(Optional.of(period));
        when(feeTypes.findById(20L)).thenReturn(Optional.of(type));
        when(apartments.findByStatusOrderByCodeAsc(ApartmentStatus.ACTIVE)).thenReturn(List.of(apartment));
        when(prices.findEffectivePrices(20L, period.getStartDate())).thenReturn(List.of(price));
        when(receivables.existsByApartment_IdAndFeePeriod_IdAndFeeType_Id(30L, 10L, 20L)).thenReturn(true);

        var result = service.generate(new GenerateReceivablesRequest(10L, 20L, null, null));

        assertTrue(result.isEmpty());
        verify(receivables, never()).save(any());
    }

}
