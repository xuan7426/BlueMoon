package com.bluemoon.statistics.dto.response;
import java.math.BigDecimal;
import java.util.List;
public record ContributionStatisticsResponse(BigDecimal totalReceived,int participatingApartments,List<ApartmentContribution> apartments) { public record ApartmentContribution(Long apartmentId,String apartmentCode,BigDecimal totalReceived){} }
