package com.bluemoon.payment;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.auth.entity.AdminUser;
import com.bluemoon.auth.repository.AdminUserRepository;
import com.bluemoon.collection.entity.Receivable;
import com.bluemoon.collection.entity.FeePeriod;
import com.bluemoon.fee.entity.FeeType;
import com.bluemoon.collection.entity.ReceivableStatus;
import com.bluemoon.collection.repository.ReceivableRepository;
import com.bluemoon.common.BusinessException;
import com.bluemoon.payment.dto.request.CreatePaymentRequest;
import com.bluemoon.payment.entity.PaymentMethod;
import com.bluemoon.payment.repository.PaymentAdjustmentRepository;
import com.bluemoon.payment.repository.PaymentRepository;
import com.bluemoon.payment.service.PaymentService;
import com.bluemoon.receipt.entity.Receipt;
import com.bluemoon.receipt.repository.ReceiptRepository;
import com.bluemoon.security.CurrentUser;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {
    @Mock private ReceivableRepository receivables;
    @Mock private PaymentRepository payments;
    @Mock private PaymentAdjustmentRepository adjustments;
    @Mock private ReceiptRepository receipts;
    @Mock private AdminUserRepository admins;
    @Mock private CurrentUser currentUser;

    @InjectMocks private PaymentService service;

    private Receivable receivable() {
        Apartment apartment = new Apartment();
        apartment.setCode("A-101");

        Receivable receivable = new Receivable();
        receivable.setCode("R-101");
        receivable.setApartment(apartment);

        // Receivable requires FeeType and FeePeriod relations in production.
        // Populate them in the unit-test fixture because PaymentMapper reads both names.
        FeeType feeType = new FeeType();
        feeType.setId(1L);
        feeType.setCode("PHI_DICH_VU");
        feeType.setName("Phí dịch vụ");
        receivable.setFeeType(feeType);

        FeePeriod feePeriod = new FeePeriod();
        feePeriod.setId(1L);
        feePeriod.setCode("2026-12");
        feePeriod.setName("Kỳ thu tháng 12/2026");
        receivable.setFeePeriod(feePeriod);

        receivable.setAmountDue(new BigDecimal("350000"));
        receivable.setAmountPaid(new BigDecimal("100000"));
        receivable.setStatus(ReceivableStatus.PARTIALLY_PAID);
        return receivable;
    }

    @Test
    void create_partialPayment_updatesReceivableInSameFlow() {
        Receivable receivable = receivable();

        AdminUser admin = new AdminUser();
        admin.setUsername("admin");

        when(receivables.findByIdForUpdate(1L)).thenReturn(Optional.of(receivable));
        when(currentUser.adminId()).thenReturn(1L);
        when(admins.findById(1L)).thenReturn(Optional.of(admin));
        when(payments.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(receipts.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.create(new CreatePaymentRequest(1L, new BigDecimal("50000"),
                LocalDate.of(2026, 12, 11), PaymentMethod.CASH, "Thu mot phan"));

        assertNotNull(response);
        assertEquals(new BigDecimal("150000"), receivable.getAmountPaid());
        assertEquals(ReceivableStatus.PARTIALLY_PAID, receivable.getStatus());
        verify(receivables).save(receivable);
        verify(payments).save(any());

        ArgumentCaptor<Receipt> receiptCaptor = ArgumentCaptor.forClass(Receipt.class);
        verify(receipts).save(receiptCaptor.capture());
        assertNotNull(receiptCaptor.getValue().getPayment());
        assertEquals("GD-", receiptCaptor.getValue().getPayment().getCode().substring(0, 3));
        assertEquals(new BigDecimal("50000"), receiptCaptor.getValue().getAmount());
    }

    @Test
    void create_rejectsPaymentAboveOutstanding() {
        Receivable receivable = receivable();
        when(receivables.findByIdForUpdate(1L)).thenReturn(Optional.of(receivable));

        assertThrows(BusinessException.class, () -> service.create(
                new CreatePaymentRequest(1L, new BigDecimal("250001"),
                        LocalDate.of(2026, 12, 11), PaymentMethod.CASH, null)));

        verify(payments, never()).save(any());
        verify(receipts, never()).save(any());
        verify(receivables, never()).save(any());
    }


    @Test
    void create_rejectsCancelledReceivable() {
        Receivable receivable = receivable();
        receivable.setStatus(ReceivableStatus.CANCELLED);

        when(receivables.findByIdForUpdate(1L))
                .thenReturn(Optional.of(receivable));

        assertThrows(BusinessException.class, () -> service.create(
                new CreatePaymentRequest(
                        1L,
                        new BigDecimal("50000"),
                        LocalDate.of(2026, 12, 11),
                        PaymentMethod.CASH,
                        null
                )
        ));

        verify(payments, never()).save(any());
        verify(receipts, never()).save(any());
        verify(receivables, never()).save(any());
    }

}
