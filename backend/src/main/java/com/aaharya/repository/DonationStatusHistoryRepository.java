package com.aaharya.repository;

import com.aaharya.entity.Donation;
import com.aaharya.entity.DonationStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DonationStatusHistoryRepository extends JpaRepository<DonationStatusHistory, Long> {
  List<DonationStatusHistory> findByDonationOrderByCreatedAtAsc(Donation donation);
  List<DonationStatusHistory> findByDonationIdOrderByCreatedAtAsc(Long donationId);
}
