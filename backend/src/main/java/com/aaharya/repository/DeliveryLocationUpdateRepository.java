package com.aaharya.repository;

import com.aaharya.entity.DeliveryLocationUpdate;
import com.aaharya.entity.VolunteerAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DeliveryLocationUpdateRepository extends JpaRepository<DeliveryLocationUpdate, Long> {
  List<DeliveryLocationUpdate> findByAssignmentOrderByRecordedAtDesc(VolunteerAssignment assignment);
  void deleteByRecordedAtBefore(java.time.Instant cutoff);
}
