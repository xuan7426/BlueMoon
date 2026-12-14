package com.bluemoon.succession.repository;
import com.bluemoon.succession.entity.RootAdminInspectionReport;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
public interface RootAdminInspectionReportRepository extends JpaRepository<RootAdminInspectionReport, Long> {
 Page<RootAdminInspectionReport> findAllByOrderBySentAtDesc(Pageable pageable);
 Page<RootAdminInspectionReport> findBySender_IdOrderBySentAtDesc(Long senderId, Pageable pageable);
 Page<RootAdminInspectionReport> findAllByStatusOrderBySentAtDesc(String status, Pageable pageable);
 Page<RootAdminInspectionReport> findBySender_IdAndStatusOrderBySentAtDesc(Long senderId, String status, Pageable pageable);
 long countByStatus(String status);
}
