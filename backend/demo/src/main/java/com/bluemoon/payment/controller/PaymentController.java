package com.bluemoon.payment.controller;
import com.bluemoon.payment.dto.request.*;import com.bluemoon.payment.dto.response.*;import com.bluemoon.payment.entity.PaymentStatus;import com.bluemoon.payment.service.PaymentService;import jakarta.validation.Valid;import org.springframework.format.annotation.DateTimeFormat;import org.springframework.http.HttpStatus;import org.springframework.web.bind.annotation.*;import java.time.LocalDate;import java.util.List;
@RestController @RequestMapping("/api/payments") public class PaymentController {
 private final PaymentService service;public PaymentController(PaymentService s){service=s;}
 @PostMapping @ResponseStatus(HttpStatus.CREATED) public PaymentResponse create(@Valid @RequestBody CreatePaymentRequest r){return service.create(r);}
 @GetMapping public List<PaymentResponse> search(@RequestParam(required=false) Long receivableId,@RequestParam(required=false) Long apartmentId,@RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate fromDate,@RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate toDate,@RequestParam(required=false) PaymentStatus status){return service.search(receivableId,apartmentId,fromDate,toDate,status);}
 @GetMapping("/{id}") public PaymentDetailResponse get(@PathVariable Long id){return service.get(id);}
 @PatchMapping("/{id}/cancel") public PaymentResponse cancel(@PathVariable Long id,@Valid @RequestBody AdjustPaymentRequest r){return service.cancel(id,r);}
 @GetMapping("/{id}/adjustments") public List<PaymentAdjustmentResponse> adjustments(@PathVariable Long id){return service.adjustments(id);}
}
