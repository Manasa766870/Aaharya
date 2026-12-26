package com.aaharya.repository;

import com.aaharya.entity.*;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import java.util.List;
import java.util.Optional;

public interface VolunteerAssignmentRepository extends JpaRepository<VolunteerAssignment, Long> {
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  Optional<VolunteerAssignment> findWithLockById(Long id);

  Optional<VolunteerAssignment> findByRequest(DonationRequest request);
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  Optional<VolunteerAssignment> findWithLockByRequest(DonationRequest request);
  Optional<VolunteerAssignment> findByRequestId(Long requestId);
  List<VolunteerAssignment> findByStatusOrderByCreatedAtDesc(String status);
  List<VolunteerAssignment> findByVolunteerOrderByCreatedAtDesc(User volunteer);
  List<VolunteerAssignment> findByDonationOrderByCreatedAtDesc(Donation donation);
  List<VolunteerAssignment> findAllByOrderByCreatedAtDesc();
  long countByStatus(String status);
  long countByVolunteer(User volunteer);
  long countByVolunteerAndStatus(User volunteer, String status);
}
