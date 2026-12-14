package com.bluemoon.collection.service;

import com.bluemoon.apartment.entity.Apartment;
import com.bluemoon.apartment.entity.ApartmentStatus;
import com.bluemoon.apartment.repository.ApartmentRepository;
import com.bluemoon.collection.dto.request.GenerateReceivablesRequest;
import com.bluemoon.collection.dto.response.*;
import com.bluemoon.collection.entity.*;
import com.bluemoon.collection.repository.*;
import com.bluemoon.fee.entity.*;
import com.bluemoon.fee.repository.*;
import com.bluemoon.common.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.*;
import java.util.*;

@Service @Transactional
public class ReceivableService {
 private final ReceivableRepository receivables; private final FeePeriodRepository periods; private final FeeTypeRepository feeTypes; private final FeePriceRepository prices; private final ApartmentRepository apartments;
 public ReceivableService(ReceivableRepository r,FeePeriodRepository p,FeeTypeRepository f,FeePriceRepository pr,ApartmentRepository a){receivables=r;periods=p;feeTypes=f;prices=pr;apartments=a;}
 @Transactional(readOnly=true) public ReceivablePreviewResponse preview(GenerateReceivablesRequest req){
  FeePeriod period=periods.findById(req.feePeriodId()).orElseThrow(()->new NotFoundException("Không tìm thấy kỳ thu")); FeeType type=feeTypes.findById(req.feeTypeId()).orElseThrow(()->new NotFoundException("Không tìm thấy loại khoản thu")); validatePair(period,type);
  List<Apartment> selected=selectApartments(req.apartmentIds()); List<ReceivablePreviewResponse.Item> items=new ArrayList<>(); BigDecimal total=BigDecimal.ZERO;
  BigDecimal unitPrice=null; if(type.getMandatory()) unitPrice=effectivePrice(type,period.getStartDate());
  for(Apartment a:selected){ BigDecimal amount; BigDecimal price=unitPrice;
   if(type.getMandatory()) { if(isAreaBased(type)) amount=a.getArea().multiply(unitPrice).setScale(2,RoundingMode.HALF_UP); else if(isFixedAmount(type)) amount=unitPrice; else throw BusinessException.badRequest("Cách tính khoản thu chưa được hỗ trợ: "+type.getCalculationMethod()); }
   else { throw BusinessException.badRequest("Khoản đóng góp tự nguyện phải được ghi nhận qua API /api/contributions"); }
   boolean exists=receivables.existsByApartment_IdAndFeePeriod_IdAndFeeType_Id(a.getId(),period.getId(),type.getId()); items.add(new ReceivablePreviewResponse.Item(a.getId(),a.getCode(),a.getArea(),price,amount,exists)); total=total.add(amount);
  }
  return new ReceivablePreviewResponse(period.getId(),type.getId(),items.size(),total,items);
 }
 public List<ReceivableResponse> generate(GenerateReceivablesRequest req){
  ReceivablePreviewResponse preview=preview(req); FeePeriod period=periods.findById(req.feePeriodId()).orElseThrow(); FeeType type=feeTypes.findById(req.feeTypeId()).orElseThrow(); List<ReceivableResponse> result=new ArrayList<>();
  for(var item:preview.items()){
   // Idempotent: skip apartment/fee/period combinations already generated.
   // This prevents a single existing receivable from aborting the whole batch.
   if(item.alreadyGenerated()) continue;
   Apartment a=apartments.findById(item.apartmentId()).orElseThrow();
   Receivable r=new Receivable(); r.setCode("PTT-"+UUID.randomUUID().toString().substring(0,8).toUpperCase());
   r.setApartment(a); r.setFeePeriod(period); r.setFeeType(type); r.setAmountDue(item.amount());
   r.setCalculationMethodSnapshot(type.getCalculationMethod());
   r.setMandatorySnapshot(Boolean.TRUE.equals(type.getMandatory()));
   r.setAmountPaid(BigDecimal.ZERO); r.setAreaSnapshot(type.getMandatory()?a.getArea():null);
   r.setUnitPriceSnapshot(item.unitPrice()); r.setStatus(ReceivableStatus.UNPAID);
   result.add(map(receivables.save(r)));
  }
  return result;
 }
 @Transactional(readOnly=true) public List<ReceivableResponse> search(Long apartmentId,Long periodId,Long feeTypeId,ReceivableStatus status){return receivables.search(apartmentId,periodId,feeTypeId,status).stream().map(this::map).toList();}
 @Transactional(readOnly=true) public ReceivableResponse get(Long id){return map(receivables.findById(id).orElseThrow(()->new NotFoundException("Không tìm thấy khoản phải thu")));}
 private void validatePair(FeePeriod p,FeeType t){if(!Boolean.TRUE.equals(t.getMandatory()))throw BusinessException.badRequest("Khoản đóng góp tự nguyện không tạo công nợ; dùng API /api/contributions để ghi nhận số tiền thực nhận");if(p.getPeriodType()!=FeePeriodType.DINH_KY)throw BusinessException.badRequest("Khoản thu bắt buộc chỉ áp dụng cho kỳ định kỳ");if(!"DANG_THU".equals(p.getStatus()))throw BusinessException.badRequest("Kỳ thu chưa ở trạng thái đang thu");if("NGUNG_AP_DUNG".equals(t.getStatus()))throw BusinessException.badRequest("Loại khoản thu đã ngừng áp dụng");}
 private List<Apartment> selectApartments(List<Long> ids){List<Apartment> all;if(ids==null||ids.isEmpty()){all=apartments.findByStatusOrderByCodeAsc(ApartmentStatus.ACTIVE);}else{all=apartments.findAllById(ids);if(all.size()!=new HashSet<>(ids).size())throw BusinessException.badRequest("Danh sách có căn hộ không tồn tại hoặc bị lặp");if(all.stream().anyMatch(a->a.getStatus()!=ApartmentStatus.ACTIVE))throw BusinessException.badRequest("Chỉ được lập khoản phải thu cho căn hộ đang hoạt động");all=all.stream().sorted(Comparator.comparing(Apartment::getCode)).toList();}if(all.isEmpty())throw BusinessException.badRequest("Không có căn hộ đang hoạt động trong phạm vi đã chọn");return all;}
 private boolean isAreaBased(FeeType type){String method=type.getCalculationMethod()==null?"":type.getCalculationMethod().trim().toUpperCase(Locale.ROOT);return method.contains("DIEN_TICH")||method.contains("DIỆN TÍCH")||method.contains("THEO DIEN TICH")||method.contains("THEO DIỆN TÍCH");}
 private boolean isFixedAmount(FeeType type){String method=type.getCalculationMethod()==null?"":type.getCalculationMethod().trim().toUpperCase(Locale.ROOT);return method.equals("CO_DINH")||method.equals("SỐ TIỀN CỐ ĐỊNH")||method.equals("SO_TIEN_CO_DINH")||method.equals("FIXED_AMOUNT");}
 private BigDecimal effectivePrice(FeeType t,java.time.LocalDate date){List<FeePrice> found=prices.findEffectivePrices(t.getId(),date); if(found.isEmpty())throw BusinessException.badRequest("Không có đơn giá hiệu lực tại ngày bắt đầu kỳ thu"); if(found.size()>1)throw BusinessException.conflict("Có nhiều đơn giá cùng hiệu lực"); return found.get(0).getAmount();}
 private ReceivableResponse map(Receivable r){return new ReceivableResponse(r.getId(),r.getCode(),r.getApartment().getId(),r.getApartment().getCode(),r.getFeePeriod().getId(),r.getFeePeriod().getName(),r.getFeeType().getId(),r.getFeeType().getName(),r.getAmountDue(),r.getAmountPaid(),r.getOutstanding(),Boolean.TRUE.equals(r.getFeeType().getMandatory()),r.getStatus());}
}
