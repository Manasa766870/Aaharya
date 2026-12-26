package com.aaharya.service;

import com.aaharya.entity.DonationRequest;
import com.aaharya.entity.VolunteerAssignment;
import com.aaharya.repository.DonationRequestRepository;
import com.aaharya.repository.VolunteerAssignmentRepository;
import com.aaharya.repository.VolunteerAssignmentAttemptRepository;
import com.aaharya.repository.DeliveryLocationUpdateRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class DeliveryCoordinationService {
  private final VolunteerAssignmentRepository assignments;
  private final DonationRequestRepository requests;
  private final SettingsService settings;
  private final StatusHistoryService statusHistory;
  private final NotificationService notifications;
  private final VolunteerOfferService volunteerOffers;
  private final VolunteerAssignmentAttemptRepository attempts;
  private final DeliveryLocationUpdateRepository locationUpdates;

  public DeliveryCoordinationService(
      VolunteerAssignmentRepository assignments,
      DonationRequestRepository requests,
      SettingsService settings,
      StatusHistoryService statusHistory,
      NotificationService notifications,
      VolunteerOfferService volunteerOffers,
      VolunteerAssignmentAttemptRepository attempts,
      DeliveryLocationUpdateRepository locationUpdates
  ) {
    this.assignments = assignments;
    this.requests = requests;
    this.settings = settings;
    this.statusHistory = statusHistory;
    this.notifications = notifications;
    this.volunteerOffers = volunteerOffers;
    this.attempts = attempts;
    this.locationUpdates = locationUpdates;
  }

  @Scheduled(fixedDelay = 60000, initialDelay = 15000)
  @Transactional
  public void moveUnclaimedTasksToFallback() {
    int timeoutMinutes = Math.max(1, settings.getInt("volunteer_assignment_timeout_minutes", 30));
    Instant cutoff = Instant.now().minusSeconds(timeoutMinutes * 60L);

    assignments.findByStatusOrderByCreatedAtDesc("AVAILABLE").stream()
        .filter(assignment -> (assignment.getOfferedAt() != null
            ? assignment.getOfferedAt()
            : assignment.getCreatedAt()).isBefore(cutoff))
        .map(VolunteerAssignment::getId)
        .forEach(this::expireVolunteerOffer);
  }

  @Scheduled(cron = "0 30 2 * * *")
  @Transactional
  public void purgeOldLocationUpdates() {
    locationUpdates.deleteByRecordedAtBefore(Instant.now().minus(24, ChronoUnit.HOURS));
  }

  private void expireVolunteerOffer(Long assignmentId) {
    VolunteerAssignment snapshot = assignments.findById(assignmentId).orElse(null);
    if (snapshot == null) return;
    DonationRequest request = requests.findWithLockById(snapshot.getRequest().getId()).orElse(null);
    if (request == null) return;
    VolunteerAssignment assignment = assignments.findWithLockById(assignmentId).orElse(null);
    if (assignment == null || !"AVAILABLE".equals(assignment.getStatus())) return;

    if (!"ACCEPTED".equals(request.getStatus())) return;

    if (assignment.getVolunteer() != null) {
      attempts.findByAssignmentAndVolunteer(assignment, assignment.getVolunteer()).ifPresent(attempt -> {
        attempt.setOutcome("EXPIRED");
        attempt.setRespondedAt(Instant.now());
        attempt.setReason("Response timeout");
        attempts.save(attempt);
      });
      assignment.setVolunteer(null);
      assignments.save(assignment);
      if (volunteerOffers.offerNext(assignment)) {
        notifications.notify(snapshot.getVolunteer(),
            "Assignment expired",
            "Your offer for " + snapshot.getDonation().getTitle() + " expired.",
            "WARNING",
            "/dashboard/volunteer/available");
        return;
      }
    }

    assignment.setStatus("AWAITING_ARRANGEMENT");
    assignments.save(assignment);
    request.setStatus("AWAITING_ARRANGEMENT");
    requests.save(request);
    statusHistory.record(assignment.getDonation(), request, "ACCEPTED", "AWAITING_ARRANGEMENT", null,
        "No volunteer accepted before the configured assignment timeout");
    notifications.notify(request.getRecipient(),
        "Alternative delivery needed",
        "No volunteer accepted " + assignment.getDonation().getTitle() + " in time. Arrange self-pickup or donor delivery.",
        "WARNING",
        "/dashboard/recipient/requests");
    notifications.notify(assignment.getDonation().getDonor(),
        "Alternative delivery needed",
        "No volunteer accepted " + assignment.getDonation().getTitle() + " in time. Coordinate an alternative with the recipient.",
        "WARNING",
        "/dashboard/donor/requests");
  }
}
