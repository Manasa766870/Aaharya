package com.aaharya.repository;

import com.aaharya.entity.Donation;
import com.aaharya.entity.DonationRequest;
import com.aaharya.entity.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface DonationRequestRepository extends JpaRepository<DonationRequest, Long> {
  List<DonationRequest> findByRecipientOrderByCreatedAtDesc(User recipient);
  List<DonationRequest> findByDonationDonorOrderByCreatedAtDesc(User donor);
  List<DonationRequest> findByDonation(Donation donation);
  List<DonationRequest> findByDonationOrderByCreatedAtDesc(Donation donation);
  List<DonationRequest> findAllByOrderByCreatedAtDesc();
  boolean existsByDonationAndRecipientAndStatusIn(Donation donation, User recipient, List<String> statuses);
  boolean existsByDonationAndStatusIn(Donation donation, List<String> statuses);
  long countByStatus(String status);
  long countByDonationDonorAndStatus(User donor, String status);
  long countByRecipient(User recipient);
  long countByRecipientAndStatus(User recipient, String status);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  Optional<DonationRequest> findWithLockById(Long id);

  @Query("SELECT COALESCE(SUM(r.quantity), 0) FROM DonationRequest r WHERE r.recipient = :recipient AND r.status = 'COMPLETED'")
  BigDecimal sumCompletedQuantityByRecipient(@Param("recipient") User recipient);
}
