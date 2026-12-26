package com.aaharya.service;

import com.aaharya.repository.VolunteerAssignmentRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AssignmentOtpMigrationService {
  private final VolunteerAssignmentRepository assignments;
  private final PasswordEncoder passwordEncoder;

  public AssignmentOtpMigrationService(
      VolunteerAssignmentRepository assignments,
      PasswordEncoder passwordEncoder
  ) {
    this.assignments = assignments;
    this.passwordEncoder = passwordEncoder;
  }

  @PostConstruct
  @Transactional
  public void migrateLegacyAssignmentOtps() {
    assignments.findAll().forEach(assignment -> {
      boolean changed = false;
      if (assignment.getPickupOtpHash() == null && assignment.getPickupOtp() != null
          && !assignment.getPickupOtp().isBlank()) {
        assignment.setPickupOtpHash(passwordEncoder.encode(assignment.getPickupOtp()));
        assignment.setPickupOtp(null);
        changed = true;
      }
      if (assignment.getDeliveryOtpHash() == null && assignment.getDeliveryOtp() != null
          && !assignment.getDeliveryOtp().isBlank()) {
        assignment.setDeliveryOtpHash(passwordEncoder.encode(assignment.getDeliveryOtp()));
        assignment.setDeliveryOtp(null);
        changed = true;
      }
      if (changed) assignments.save(assignment);
    });
  }
}
