package com.aaharya.repository;

import com.aaharya.entity.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {
  List<Feedback> findByDonationIdOrderByCreatedAtDesc(Long donationId);
  List<Feedback> findByToUserOrderByCreatedAtDesc(com.aaharya.entity.User toUser);
}
