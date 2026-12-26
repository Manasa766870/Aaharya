package com.aaharya.repository;

import com.aaharya.entity.DeliveryArrangement;
import com.aaharya.entity.DonationRequest;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import java.util.Optional;

public interface DeliveryArrangementRepository extends JpaRepository<DeliveryArrangement, Long> {
  Optional<DeliveryArrangement> findByRequest(DonationRequest request);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  Optional<DeliveryArrangement> findWithLockById(Long id);
}
