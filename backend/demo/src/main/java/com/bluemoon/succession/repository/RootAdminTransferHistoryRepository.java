package com.bluemoon.succession.repository;
import com.bluemoon.succession.entity.RootAdminTransferHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface RootAdminTransferHistoryRepository extends JpaRepository<RootAdminTransferHistory, Long> {
 List<RootAdminTransferHistory> findAllByOrderByTransferredAtDesc();
}
