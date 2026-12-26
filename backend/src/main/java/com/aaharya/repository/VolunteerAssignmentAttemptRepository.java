package com.aaharya.repository;

import com.aaharya.entity.User;
import com.aaharya.entity.VolunteerAssignment;
import com.aaharya.entity.VolunteerAssignmentAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface VolunteerAssignmentAttemptRepository extends JpaRepository<VolunteerAssignmentAttempt, Long> {
  Optional<VolunteerAssignmentAttempt> findByAssignmentAndVolunteer(VolunteerAssignment assignment, User volunteer);
  boolean existsByAssignmentAndVolunteer(VolunteerAssignment assignment, User volunteer);
  long countByVolunteerAndOutcome(User volunteer, String outcome);
}
