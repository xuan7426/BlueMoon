package com.bluemoon.fee.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.bluemoon.fee.dto.request.CreateFeePriceRequest;
import com.bluemoon.fee.dto.request.CreateFeeTypeRequest;
import com.bluemoon.fee.dto.request.UpdateFeeTypeRequest;
import com.bluemoon.fee.dto.response.FeePriceResponse;
import com.bluemoon.fee.dto.response.FeeTypeResponse;
import com.bluemoon.fee.entity.FeePrice;
import com.bluemoon.fee.entity.FeeType;
import com.bluemoon.fee.mapper.FeeTypeMapper;
import com.bluemoon.fee.repository.FeePriceRepository;
import com.bluemoon.fee.repository.FeeTypeRepository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;
import java.util.ArrayList;

@Service
@Transactional
public class FeeTypeService {

    private final FeeTypeRepository types;
    private final FeePriceRepository prices;
    private final FeeTypeMapper mapper;

    public FeeTypeService(
            FeeTypeRepository types,
            FeePriceRepository prices,
            FeeTypeMapper mapper
    ) {
        this.types = types;
        this.prices = prices;
        this.mapper = mapper;
    }

    public FeeTypeResponse create(CreateFeeTypeRequest request) {
        String code = request.code().trim();
        if (types.existsByCode(code)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Mã khoản thu đã tồn tại");
        }

        FeeType feeType = new FeeType();
        feeType.setCode(code);
        feeType.setName(request.name().trim());
        feeType.setCategory(request.category().trim());
        feeType.setUnit(request.unit());
        feeType.setCalculationMethod(request.calculationMethod());
        feeType.setCollectionCycle(request.collectionCycle().trim());
        feeType.setMandatory(request.mandatory());
        feeType.setEffectiveFrom(request.effectiveFrom());
        feeType.setStatus("DANG_AP_DUNG");

        FeeType savedType = types.save(feeType);

        // Đơn giá ban đầu là tùy chọn; API thêm đơn giá riêng vẫn được giữ.
        if (request.initialPrice() != null) {
            FeePrice initialPrice = new FeePrice();
            initialPrice.setFeeType(savedType);
            initialPrice.setAmount(request.initialPrice());
            initialPrice.setValidFrom(request.effectiveFrom());
            initialPrice.setValidTo(null);
            prices.save(initialPrice);
        }

        return mapper.toResponse(savedType);
    }

    @Transactional(readOnly = true)
    public List<FeeTypeResponse> findAll() {
        return types.findAll().stream().map(mapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<FeeTypeResponse> search(
            String code,
            String name,
            String category,
            String status,
            Boolean mandatory
    ) {
        Specification<FeeType> spec = (root, query, cb) -> {
            List<jakarta.persistence.criteria.Predicate> predicates =
                new ArrayList<>();
            if (code != null && !code.isBlank()) {
                predicates.add(
                    cb.like(
                        cb.lower(root.get("code")),
                        "%" + code.trim().toLowerCase() + "%"
                    )
                );
            }
            if (name != null && !name.isBlank()) {
                predicates.add(
                    cb.like(
                        cb.lower(root.get("name")),
                        "%" + name.trim().toLowerCase() + "%"
                    )
                );
            }
            if (category != null && !category.isBlank()) {
                predicates.add(
                    cb.equal(root.get("category"), category.trim())
                );
            }
            if (status != null && !status.isBlank()) {
                predicates.add(
                        cb.equal(root.get("status"), status.trim())
                );
            }
            if (mandatory != null) {
                predicates.add(
                    cb.equal(root.get("mandatory"), mandatory)
                );
            }
            query.orderBy(cb.desc(root.get("id")));

            return cb.and(predicates.toArray(
                new jakarta.persistence.criteria.Predicate[0]
            ));
        };
        return types.findAll(spec).stream().map(mapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public FeeTypeResponse findById(Long id) {
        return mapper.toResponse(get(id));
    }

    public FeeTypeResponse update(Long id, UpdateFeeTypeRequest request) {
        FeeType feeType = get(id);
        feeType.setName(request.name().trim());
        feeType.setCategory(request.category().trim());
        feeType.setUnit(request.unit());
        feeType.setCalculationMethod(request.calculationMethod());
        feeType.setCollectionCycle(request.collectionCycle().trim());
        return mapper.toResponse(types.save(feeType));
    }

    public FeeTypeResponse deactivate(Long id) {
        FeeType feeType = get(id);
        feeType.setStatus("NGUNG_AP_DUNG");
        return mapper.toResponse(types.save(feeType));
    }

    public FeePriceResponse addPrice(Long id, CreateFeePriceRequest request) {
        FeeType feeType = get(id);
        validatePriceDates(request.validFrom(), request.validTo());
        ensureNoPriceOverlap(id, request.validFrom(), request.validTo());

        FeePrice price = new FeePrice();
        price.setFeeType(feeType);
        price.setAmount(request.amount());
        price.setValidFrom(request.validFrom());
        price.setValidTo(request.validTo());

        return mapper.toPriceResponse(prices.save(price));
    }

    @Transactional(readOnly = true)
    public List<FeePriceResponse> prices(Long id) {
        get(id);
        return prices.findByFeeType_IdOrderByValidFromDesc(id)
                .stream()
                .map(mapper::toPriceResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public FeePriceResponse effectivePrice(Long id, LocalDate effectiveDate) {
        get(id);
        List<FeePrice> matches = prices.findEffectivePrices(id, effectiveDate);

        if (matches.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy đơn giá có hiệu lực tại ngày được chọn"
            );
        }

        // Nếu dữ liệu lịch sử bị chồng lấn, không âm thầm chọn một mức giá.
        if (matches.size() > 1) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Có nhiều đơn giá cùng có hiệu lực tại ngày được chọn"
            );
        }

        return mapper.toPriceResponse(matches.get(0));
    }

    private void validatePriceDates(LocalDate validFrom, LocalDate validTo) {
        if (validTo != null && validTo.isBefore(validFrom)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Ngày kết thúc phải từ ngày bắt đầu trở đi"
            );
        }
    }

    private void ensureNoPriceOverlap(
            Long feeTypeId,
            LocalDate validFrom,
            LocalDate validTo
    ) {
        boolean overlap;
        if (validTo == null) {
            overlap = prices.existsByFeeType_IdAndValidToIsNull(feeTypeId)
                    || prices.existsByFeeType_IdAndValidToGreaterThanEqual(
                            feeTypeId, validFrom);
        } else {
            overlap = prices
                    .existsByFeeType_IdAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                            feeTypeId, validTo, validFrom)
                    || prices
                    .existsByFeeType_IdAndValidToIsNullAndValidFromLessThanEqual(
                            feeTypeId, validTo);
        }

        if (overlap) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Khoảng thời gian đơn giá bị chồng lấn"
            );
        }
    }

    private FeeType get(Long id) {
        return types.findById(id).orElseThrow(() ->
                new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy loại khoản thu"
                )
        );
    }

    private String normalize(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
