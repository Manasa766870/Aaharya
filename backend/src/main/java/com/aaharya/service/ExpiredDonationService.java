package com.aaharya.service;

import com.aaharya.entity.Donation;
import com.aaharya.entity.DonationRequest;
import com.aaharya.entity.VolunteerAssignment;
import com.aaharya.repository.DonationRepository;
import com.aaharya.repository.DonationRequestRepository;
import com.aaharya.repository.VolunteerAssignmentRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Service
public class ExpiredDonationService {
  private final DonationRepository donations;
  private final DonationRequestRepository requests;
  private final VolunteerAssignmentRepository assignments;
  private final StatusHistoryService statusHistory;
  private final NotificationService notifications;

  public ExpiredDonationService(
      DonationRepository donations,
      DonationRequestRepository requests,
      VolunteerAssignmentRepository assignments,
      StatusHistoryService statusHistory,
      NotificationService notifications
  ) {
    this.donations = donations;
    this.requests = requests;
    this.assignments = assignments;
    this.statusHistory = statusHistory;
    this.notifications = notifications;
  }

  @Scheduled(fixedDelay = 60000, initialDelay = 10000)
  @Transactional
  public void expireOverdueDonations() {
    Instant now = Instant.now();
    List<Donation> active = donations.findByStatusIn(List.of("POSTED", "ACCEPTED", "VOLUNTEER_ASSIGNED"));

    for (Donation donation : active) {
      Instant deadline = donation.getCollectionDeadline();
      if (deadline == null || !deadline.isBefore(now)) continue;

      String previousStatus = donation.getStatus();
      donation.setStatus("EXPIRED");
      donation.setAvailableQuantity(BigDecimal.ZERO);
      donations.save(donation);
      statusHistory.record(donation, null, previousStatus, "EXPIRED", donation.getDonor(),
          "Donation expired after collection deadline");
      notifications.notify(donation.getDonor(),
          "Donation expired",
          donation.getTitle() + " passed its collection deadline and was removed from active listings.",
          "WARNING",
          "/dashboard/donor/history");

      requests.findByDonation(donation).stream()
          .filter(request -> List.of("REQUESTED", "ACCEPTED", "VOLUNTEER_ASSIGNED").contains(request.getStatus()))
          .forEach(request -> {
            String previousRequestStatus = request.getStatus();
            request.setStatus("REJECTED");
            request.setRejectionReason("Donation expired after its collection deadline");
            requests.save(request);
            VolunteerAssignment assignment = assignments.findByRequest(request).orElse(null);
            if (assignment != null && List.of("AVAILABLE", "ASSIGNED").contains(assignment.getStatus())) {
              assignment.setStatus("EXPIRED");
              assignments.save(assignment);
              if (assignment.getVolunteer() != null) {
                notifications.notify(assignment.getVolunteer(),
                    "Delivery assignment expired",
                    "The collection deadline for " + donation.getTitle() + " has passed.",
                    "WARNING",
                    "/dashboard/volunteer/completed");
              }
            }
            statusHistory.record(donation, request, previousRequestStatus, "REJECTED",
                donation.getDonor(), "Request closed because donation expired");
            notifications.notify(request.getRecipient(),
                "Donation expired",
                "The request for " + donation.getTitle() + " was closed after the collection deadline.",
                "WARNING",
                "/dashboard/recipient/history");
          });
    }
  }
}
