package com.aaharya.service;

import com.aaharya.entity.*;
import com.aaharya.exception.ApiException;
import com.aaharya.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;

@Service
public class VolunteerOfferService {
  private final UserRepository users;
  private final VolunteerProfileRepository profiles;
  private final VolunteerAssignmentAttemptRepository attempts;
  private final VolunteerAssignmentRepository assignments;
  private final GoogleRoutesService routes;
  private final NotificationService notifications;

  public VolunteerOfferService(
      UserRepository users,
      VolunteerProfileRepository profiles,
      VolunteerAssignmentAttemptRepository attempts,
      VolunteerAssignmentRepository assignments,
      GoogleRoutesService routes,
      NotificationService notifications
  ) {
    this.users = users;
    this.profiles = profiles;
    this.attempts = attempts;
    this.assignments = assignments;
    this.routes = routes;
    this.notifications = notifications;
  }

  @Transactional
  public boolean offerNext(VolunteerAssignment assignment) {
    if (!"AVAILABLE".equals(assignment.getStatus())) return false;

    List<User> candidates = users.findByRoleOrderByCreatedAtDesc(UserRole.VOLUNTEER).stream()
        .filter(User::isActive)
        .filter(user -> !attempts.existsByAssignmentAndVolunteer(assignment, user))
        .filter(user -> assignments.countByVolunteerAndStatus(user, "ASSIGNED") + assignments.countByVolunteerAndStatus(user, "PICKED_UP") == 0)
        .sorted(Comparator.comparingInt(user -> matchScore(assignment, user)))
        .toList();

    int notified = 0;
    for (User volunteer : candidates) {
      VolunteerProfile profile = profiles.findByUser(volunteer).orElse(null);
      if (profile == null || !"AVAILABLE".equalsIgnoreCase(profile.getAvailabilityStatus())) continue;
      if (profile.getMaxCarryingCapacityKg() != null
          && assignment.getDonation().getQuantity().compareTo(profile.getMaxCarryingCapacityKg()) > 0) continue;
      if (assignment.getDonation().getCollectionDeadline() != null
          && !assignment.getDonation().getCollectionDeadline().isAfter(Instant.now())) continue;

      notifications.notify(volunteer,
          "New delivery opportunity",
          "A delivery opportunity is available for " + assignment.getDonation().getTitle(),
          "INFO",
          "/dashboard/volunteer/available");
      notified++;
    }

    assignment.setVolunteer(null);
    assignment.setOfferedAt(Instant.now());
    assignments.save(assignment);
    return notified > 0;
  }

  private int matchScore(VolunteerAssignment assignment, User volunteer) {
    int score = 0;
    Donation donation = assignment.getDonation();
    DonationRequest request = assignment.getRequest();
    if (donation.getCity() != null && volunteer.getCity() != null
        && donation.getCity().equalsIgnoreCase(volunteer.getCity().trim())) score -= 100;

    VolunteerProfile profile = profiles.findByUser(volunteer).orElse(null);
    if (profile != null) {
      if (profile.getServiceArea() != null && donation.getCity() != null
          && profile.getServiceArea().toLowerCase().contains(donation.getCity().toLowerCase())) score -= 50;
    }

    if (volunteer.getLatitude() != null && volunteer.getLongitude() != null
        && donation.getPickupLatitude() != null && donation.getPickupLongitude() != null) {
      try {
        var route = routes.calculate(
            volunteer.getLatitude(), volunteer.getLongitude(),
            donation.getPickupLatitude(), donation.getPickupLongitude());
        long minutes = parseDurationMinutes(route.duration());
        score += (int) minutes;
      } catch (ApiException ignored) {
        // Route API failure does not prevent city/service-area matching.
      }
    }

    if (request.getRecipient().getLatitude() != null && request.getRecipient().getLongitude() != null
        && donation.getPickupLatitude() != null && donation.getPickupLongitude() != null) {
      try {
        var deliveryRoute = routes.calculate(
            donation.getPickupLatitude(), donation.getPickupLongitude(),
            request.getRecipient().getLatitude(), request.getRecipient().getLongitude());
        long minutes = parseDurationMinutes(deliveryRoute.duration());
        score += (int) minutes;
      } catch (ApiException ignored) {
        // Delivery remains eligible when Google Routes is unavailable.
      }
    }
    return score;
  }

  private long parseDurationMinutes(String duration) {
    if (duration == null) return 0;
    try {
      return Duration.ofSeconds(Long.parseLong(duration.replace("s", "").trim())).toMinutes();
    } catch (Exception ignored) {
      return 0;
    }
  }
}
