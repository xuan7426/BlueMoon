package com.bluemoon.collection.controller;
import com.bluemoon.collection.dto.request.GenerateReceivablesRequest;
import com.bluemoon.collection.dto.response.*;
import com.bluemoon.collection.entity.ReceivableStatus;
import com.bluemoon.collection.service.ReceivableService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController @RequestMapping("/api/receivables") public class ReceivableController {
 private final ReceivableService service; public ReceivableController(ReceivableService s){service=s;}
 @PostMapping("/preview") public ReceivablePreviewResponse preview(@Valid @RequestBody GenerateReceivablesRequest r){return service.preview(r);}
 @PostMapping @ResponseStatus(HttpStatus.CREATED) public List<ReceivableResponse> generate(@Valid @RequestBody GenerateReceivablesRequest r){return service.generate(r);}
 @GetMapping public List<ReceivableResponse> search(@RequestParam(required=false) Long apartmentId,@RequestParam(required=false) Long feePeriodId,@RequestParam(required=false) Long feeTypeId,@RequestParam(required=false) ReceivableStatus status){return service.search(apartmentId,feePeriodId,feeTypeId,status);}
 @GetMapping("/{id}") public ReceivableResponse get(@PathVariable Long id){return service.get(id);}
}
