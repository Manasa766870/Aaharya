package com.aaharya.controller;

import com.aaharya.dto.response.ApiDtos.AssignmentView;
import com.aaharya.dto.response.ApiDtos.RouteEstimate;
import com.aaharya.entity.*;
import com.aaharya.exception.ApiException;
import com.aaharya.mapper.DtoMapper;
import com.aaharya.repository.*;
import com.aaharya.service.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import java.security.SecureRandom;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;

@RestController
@RequestMapping("/api/assignments")
public class AssignmentController {
  private static final SecureRandom RANDOM = new SecureRandom();
  private final VolunteerAssignmentRepository assignments;
  private final DonationRequestRepository requests;
  private final DeliveryArrangementRepository deliveryArrangements;
  private final VolunteerProfileRepository volunteerProfiles;
  private final CurrentUserService currentUser;
  private final StatusHistoryService statusHistory;
  private final NotificationService notifications;
  private final AuditService audit;
  private final SettingsService settings;
  private final GoogleRoutesService googleRoutes;
  private final VolunteerAssignmentAttemptRepository attempts;
  private final VolunteerOfferService volunteerOffers;
  private final DeliveryLocationUpdateRepository locationUpdates;
  private final DeliveryIncidentRepository incidents;
  private final FeedbackRepository feedbacks;
  private final SimpMessagingTemplate messagingTemplate;
  private final PasswordEncoder passwordEncoder;

  public AssignmentController(
      VolunteerAssignmentRepository assignments,
      DonationRequestRepository requests,
      DeliveryArrangementRepository deliveryArrangements,
      VolunteerProfileRepository volunteerProfiles,
      CurrentUserService currentUser,
      StatusHistoryService statusHistory,
      NotificationService notifications,
      AuditService audit,
      SettingsService settings,
      GoogleRoutesService googleRoutes,
      VolunteerAssignmentAttemptRepository attempts,
      VolunteerOfferService volunteerOffers,
      DeliveryLocationUpdateRepository locationUpdates,
      DeliveryIncidentRepository incidents,
      FeedbackRepository feedbacks,
      SimpMessagingTemplate messagingTemplate,
      PasswordEncoder passwordEncoder
  ) {
    this.assignments = assignments;
    this.requests = requests;
    this.deliveryArrangements = deliveryArrangements;
    this.volunteerProfiles = volunteerProfiles;
    this.currentUser = currentUser;
    this.statusHistory = statusHistory;
    this.notifications = notifications;
    this.audit = audit;
    this.settings = settings;
    this.googleRoutes = googleRoutes;
    this.attempts = attempts;
    this.volunteerOffers = volunteerOffers;
    this.locationUpdates = locationUpdates;
    this.incidents = incidents;
    this.feedbacks = feedbacks;
    this.messagingTemplate = messagingTemplate;
    this.passwordEncoder = passwordEncoder;
  }

@GetMapping("/available")
@Transactional(readOnly = true)
public List<AssignmentView> available(Authentication auth) {
    User user = currentUser.require(auth);

    if (user.getRole() != UserRole.VOLUNTEER
            && user.getRole() != UserRole.ADMIN) {
        throw ApiException.forbidden(
            "Only volunteers can view available assignments"
        );
    }

    VolunteerProfile profile = null;

    if (user.getRole() == UserRole.VOLUNTEER) {
        profile = volunteerProfiles.findByUser(user).orElse(null);

        if (!user.isActive() || profile == null
                || !"AVAILABLE".equalsIgnoreCase(
                    profile.getAvailabilityStatus())) {
            return List.of();
        }
    }

    final VolunteerProfile volunteerProfile = profile;

    return assignments.findByStatusOrderByCreatedAtDesc("AVAILABLE")
        .stream()
        .filter(a -> {
            if (user.getRole() == UserRole.ADMIN) {
                return true;
            }

            if (attempts.findByAssignmentAndVolunteer(a, user)
                    .map(attempt ->
                        List.of("DECLINED", "EXPIRED", "ACCEPTED")
                            .contains(attempt.getOutcome().toUpperCase()))
                    .orElse(false)) {
                return false;
            }

            if (a.getRequest() == null || a.getDonation() == null) {
                return false;
            }

            DonationRequest request = a.getRequest();

            String requestStatus = request.getStatus() == null
                ? ""
                : request.getStatus().toUpperCase();

            if (!List.of("ACCEPTED", "AWAITING_ARRANGEMENT")
                    .contains(requestStatus)) {
                return false;
            }

            // Exclude assignments with an active delivery arrangement.
            DeliveryArrangement arrangement =
                deliveryArrangements.findByRequest(request).orElse(null);

            if (arrangement != null) {
                String arrangementStatus = arrangement.getStatus() == null
                    ? ""
                    : arrangement.getStatus().toUpperCase();

                boolean inactiveArrangement = List.of(
                    "AWAITING_ARRANGEMENT",
                    "CANCELLED"
                ).contains(arrangementStatus);

                if (!inactiveArrangement) {
                    return false;
                }
            }

            if (a.getDonation().getCollectionDeadline() != null
                    && !a.getDonation().getCollectionDeadline()
                        .isAfter(Instant.now())) {
                return false;
            }

            if (volunteerProfile.getMaxCarryingCapacityKg() != null
                    && a.getDonation().getQuantity().compareTo(
                        volunteerProfile.getMaxCarryingCapacityKg()) > 0) {
                return false;
            }

            return true;
        })
        .map(a -> DtoMapper.toAssignmentView(a, false, false))
        .toList();
}
  @GetMapping("/my")
  @Transactional(readOnly = true)
  public List<AssignmentView> myAssignments(Authentication auth) {
    User user = currentUser.require(auth);
    if (user.getRole() != UserRole.VOLUNTEER && user.getRole() != UserRole.ADMIN) {
      throw ApiException.forbidden("Only volunteers can view their assignments");
    }
    return assignments.findByVolunteerOrderByCreatedAtDesc(user).stream()
        .map(a -> DtoMapper.toAssignmentView(a, false, true))
        .toList();
  }

  @GetMapping("/{id:\\d+}")
  @Transactional(readOnly = true)
  public AssignmentView detail(@PathVariable Long id, Authentication auth) {
    User user = currentUser.require(auth);
    VolunteerAssignment a = assignments.findById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    boolean isDonor = a.getDonation().getDonor().getId().equals(user.getId());
    boolean isRecipient = a.getRequest().getRecipient().getId().equals(user.getId());
    boolean isVolunteer = a.getVolunteer() != null && a.getVolunteer().getId().equals(user.getId());
    boolean isAdmin = user.getRole() == UserRole.ADMIN;
    if (!isDonor && !isRecipient && !isVolunteer && !isAdmin
        && !(user.getRole() == UserRole.VOLUNTEER && "AVAILABLE".equals(a.getStatus()))) {
      throw ApiException.forbidden("You are not authorized to view this assignment");
    }
    boolean includeSensitive = isDonor || isRecipient || isVolunteer || isAdmin;
    return DtoMapper.toAssignmentView(a, isDonor, isRecipient, includeSensitive);
  }

  @GetMapping("/{id:\\d+}/route")
  @Transactional(readOnly = true)
  public RouteEstimate route(@PathVariable Long id, Authentication auth) {
    AssignmentView assignment = detail(id, auth);
    if (assignment.pickupLatitude() == null || assignment.pickupLongitude() == null
        || assignment.recipientLatitude() == null || assignment.recipientLongitude() == null) {
      throw ApiException.badRequest("Set pickup and recipient coordinates before requesting a route");
    }
    return googleRoutes.calculate(
        assignment.pickupLatitude(),
        assignment.pickupLongitude(),
        assignment.recipientLatitude(),
        assignment.recipientLongitude()
    );
  }

  @PatchMapping("/{id:\\d+}/accept")
  @Transactional
  public AssignmentView accept(@PathVariable Long id, Authentication auth) {
    User volunteer = currentUser.require(auth);
    if (volunteer.getRole() != UserRole.VOLUNTEER) {
      throw ApiException.forbidden("Only volunteers can accept delivery assignments");
    }
    VolunteerAssignment snapshot = assignments.findById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    DonationRequest r = requests.findWithLockById(snapshot.getRequest().getId())
        .orElseThrow(() -> ApiException.notFound("Request not found"));
    VolunteerAssignment a = assignments.findWithLockById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    if (!"AVAILABLE".equals(a.getStatus())) {
      throw ApiException.conflict("This assignment has already been claimed");
    }
    VolunteerProfile profile = volunteerProfiles.findByUser(volunteer)
        .orElseThrow(() -> ApiException.badRequest("Complete your volunteer profile before accepting deliveries"));
    if (!volunteer.isActive()) {
      throw ApiException.forbidden("Your volunteer account is inactive");
    }
    if (!"AVAILABLE".equalsIgnoreCase(profile.getAvailabilityStatus())) {
      throw ApiException.badRequest("Set your volunteer availability to Available before accepting deliveries");
    }
    if (attempts.findByAssignmentAndVolunteer(a, volunteer)
        .map(attempt -> "DECLINED".equals(attempt.getOutcome())
            || "EXPIRED".equals(attempt.getOutcome())
            || "ACCEPTED".equals(attempt.getOutcome()))
        .orElse(false)) {
      throw ApiException.conflict("You have already responded to this assignment");
    }
    if (profile.getMaxCarryingCapacityKg() != null
        && a.getDonation().getQuantity().compareTo(profile.getMaxCarryingCapacityKg()) > 0) {
      throw ApiException.badRequest("This donation exceeds your configured carrying capacity");
    }
    long activeAssignments = assignments.countByVolunteerAndStatus(volunteer, "ASSIGNED")
        + assignments.countByVolunteerAndStatus(volunteer, "PICKED_UP");
    if (activeAssignments >= 1) {
      throw ApiException.conflict("Complete or release your active delivery before accepting another assignment");
    }
    a.setVolunteer(volunteer);
    a.setStatus("ASSIGNED");
    assignments.save(a);
    profile.setAvailabilityStatus("BUSY");
    profile.setLastAvailabilityUpdate(Instant.now());
    volunteerProfiles.save(profile);

    VolunteerAssignmentAttempt attempt = new VolunteerAssignmentAttempt();
    attempt.setAssignment(a);
    attempt.setVolunteer(volunteer);
    attempt.setOutcome("ACCEPTED");
    attempt.setRespondedAt(Instant.now());
    attempts.save(attempt);

    r.setStatus("VOLUNTEER_ASSIGNED");
    requests.save(r);

    Donation d = a.getDonation();

    statusHistory.record(d, r, "ACCEPTED", "VOLUNTEER_ASSIGNED", volunteer,
        "Volunteer " + volunteer.getName() + " accepted pickup & delivery");
    notifications.notify(d.getDonor(),
        "Volunteer assigned",
        volunteer.getName() + " has accepted " + d.getTitle() + ". Share the pickup code when the volunteer arrives.",
        "INFO",
        "/dashboard/donor/tracking");
    notifications.notify(r.getRecipient(),
        "Volunteer assigned",
        volunteer.getName() + " is assigned to deliver " + d.getTitle(),
        "INFO",
        "/dashboard/recipient/tracking");
    audit.log(volunteer, "ASSIGNMENT_ACCEPTED", "ASSIGNMENT", a.getId(), "Accepted assignment for request #" + r.getId());
    broadcastTracking(a, false);

    return DtoMapper.toAssignmentView(a, false, false, true);
  }

  @PatchMapping("/{id:\\d+}/decline")
  @Transactional
  public AssignmentView decline(@PathVariable Long id, Authentication auth, @RequestBody(required = false) DeclineRequest body) {
    User volunteer = currentUser.require(auth);
    if (volunteer.getRole() != UserRole.VOLUNTEER) {
      throw ApiException.forbidden("Only volunteers can decline delivery assignments");
    }
    VolunteerAssignment snapshot = assignments.findById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    VolunteerAssignment a = assignments.findWithLockById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    if (!"AVAILABLE".equals(a.getStatus())) {
      throw ApiException.conflict("This assignment is no longer available");
    }
    if (attempts.findByAssignmentAndVolunteer(a, volunteer)
        .map(attempt -> "DECLINED".equals(attempt.getOutcome())
            || "EXPIRED".equals(attempt.getOutcome())
            || "ACCEPTED".equals(attempt.getOutcome()))
        .orElse(false)) {
      throw ApiException.conflict("You have already responded to this assignment");
    }
    String reason = body != null && body.reason() != null && !body.reason().isBlank()
        ? body.reason().trim() : "No reason provided";
    VolunteerAssignmentAttempt attempt = new VolunteerAssignmentAttempt();
    attempt.setAssignment(a);
    attempt.setVolunteer(volunteer);
    attempt.setOutcome("DECLINED");
    attempt.setReason(reason);
    attempt.setRespondedAt(Instant.now());
    attempts.save(attempt);
    a.setVolunteerDeclineCount(a.getVolunteerDeclineCount() + 1);
    a.setVolunteer(null);
    assignments.save(a);
    volunteerOffers.offerNext(a);
    audit.log(volunteer, "ASSIGNMENT_DECLINED", "ASSIGNMENT", a.getId(), reason);
    notifications.notify(a.getDonation().getDonor(),
        "Volunteer declined assignment",
        volunteer.getName() + " declined " + a.getDonation().getTitle(),
        "INFO",
        "/dashboard/donor/requests");
    return DtoMapper.toAssignmentView(a, false, false, false);
  }

  @PatchMapping("/{id:\\d+}/pickup")
  @Transactional
  public AssignmentView confirmPickup(@PathVariable Long id, Authentication auth, @RequestBody OtpRequest body) {
    User volunteer = currentUser.require(auth);
    VolunteerAssignment snapshot = assignments.findById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    DonationRequest r = requests.findWithLockById(snapshot.getRequest().getId())
        .orElseThrow(() -> ApiException.notFound("Request not found"));
    VolunteerAssignment a = assignments.findWithLockById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    if (a.getVolunteer() == null || !a.getVolunteer().getId().equals(volunteer.getId())) {
      throw ApiException.forbidden("Only the assigned volunteer can confirm pickup");
    }
    if (!"ASSIGNED".equals(a.getStatus())) {
      throw ApiException.badRequest("Pickup cannot be confirmed in status " + a.getStatus());
    }
    if (a.getPickupOtpExpiresAt() == null || !Instant.now().isBefore(a.getPickupOtpExpiresAt())) {
      throw ApiException.badRequest("Pickup OTP has expired. Ask the donor to arrange a new pickup code.");
    }
    if (a.getOtpLockedUntil() != null && Instant.now().isBefore(a.getOtpLockedUntil())) {
      throw ApiException.badRequest("Too many OTP attempts. Try again later.");
    }
    if (body == null || body.otp() == null || a.getPickupOtpHash() == null
        || !passwordEncoder.matches(body.otp().trim(), a.getPickupOtpHash())) {
      a.setPickupAttemptCount(a.getPickupAttemptCount() + 1);
      if (a.getPickupAttemptCount() >= 5) {
        a.setOtpLockedUntil(Instant.now().plusSeconds(15 * 60));
      }
      assignments.save(a);
      throw ApiException.badRequest("Invalid pickup OTP. Ask the donor for the 6-digit pickup code.");
    }
    a.setPickupAttemptCount(0);
    a.setOtpLockedUntil(null);

    a.setStatus("PICKED_UP");
    a.setPickupConfirmedAt(Instant.now());
    a.setPickupOtpHash(null);
    a.setPickupOtp(null);
    String deliveryOtp = generateOtp();
    a.setDeliveryOtpHash(passwordEncoder.encode(deliveryOtp));
    a.setDeliveryOtp(null);
    a.setDeliveryOtpExpiresAt(Instant.now().plusSeconds(settings.getInt("delivery_otp_validity_minutes", 60) * 60L));
    assignments.save(a);

    r.setStatus("PICKED_UP");
    requests.save(r);

    Donation d = a.getDonation();

    statusHistory.record(d, r, "VOLUNTEER_ASSIGNED", "PICKED_UP", volunteer, "Pickup confirmed via OTP");
    notifications.notify(r.getRecipient(),
        "Food picked up — on the way!",
        volunteer.getName() + " has picked up " + d.getTitle() + ". Delivery OTP: " + deliveryOtp,
        "INFO",
        "/dashboard/recipient/tracking");
    audit.log(volunteer, "PICKUP_CONFIRMED", "ASSIGNMENT", a.getId(), "Verified pickup OTP");
    broadcastTracking(a, a.isTrackingActive());

    return DtoMapper.toAssignmentView(a, false, false, true);
  }

  @PatchMapping("/{id:\\d+}/deliver")
  @Transactional
  public AssignmentView confirmDelivery(@PathVariable Long id, Authentication auth, @RequestBody OtpRequest body) {
    User volunteer = currentUser.require(auth);
    VolunteerAssignment snapshot = assignments.findById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    DonationRequest r = requests.findWithLockById(snapshot.getRequest().getId())
        .orElseThrow(() -> ApiException.notFound("Request not found"));
    VolunteerAssignment a = assignments.findWithLockById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    if (a.getVolunteer() == null || !a.getVolunteer().getId().equals(volunteer.getId())) {
      throw ApiException.forbidden("Only the assigned volunteer can confirm delivery");
    }
    if (!"PICKED_UP".equals(a.getStatus())) {
      throw ApiException.badRequest("Delivery cannot be confirmed before pickup");
    }
    if (a.getDeliveryOtpExpiresAt() == null || !Instant.now().isBefore(a.getDeliveryOtpExpiresAt())) {
      throw ApiException.badRequest("Delivery OTP has expired. Ask the recipient to arrange a new delivery code.");
    }
    if (a.getOtpLockedUntil() != null && Instant.now().isBefore(a.getOtpLockedUntil())) {
      throw ApiException.badRequest("Too many OTP attempts. Try again later.");
    }
    if (body == null || body.otp() == null || a.getDeliveryOtpHash() == null
        || !passwordEncoder.matches(body.otp().trim(), a.getDeliveryOtpHash())) {
      a.setDeliveryAttemptCount(a.getDeliveryAttemptCount() + 1);
      if (a.getDeliveryAttemptCount() >= 5) {
        a.setOtpLockedUntil(Instant.now().plusSeconds(15 * 60));
      }
      assignments.save(a);
      throw ApiException.badRequest("Invalid delivery OTP. Ask the recipient organization for the 6-digit delivery code.");
    }
    a.setDeliveryAttemptCount(0);
    a.setOtpLockedUntil(null);
    a.setDeliveryOtpHash(null);
    a.setDeliveryOtp(null);

    a.setStatus("DELIVERED");
    a.setDeliveredAt(Instant.now());
    a.setTrackingActive(false);
    a.setTrackingStoppedAt(Instant.now());
    assignments.save(a);

    r.setStatus("DELIVERED");
    requests.save(r);

    Donation d = a.getDonation();

    statusHistory.record(d, r, "PICKED_UP", "DELIVERED", volunteer, "Delivery confirmed via OTP; awaiting recipient inspection");
    notifications.notify(r.getRecipient(),
        "Food delivered — please confirm receipt",
        d.getTitle() + " has arrived. Please inspect the food and confirm receipt.",
        "SUCCESS",
        "/dashboard/recipient/tracking");
    audit.log(volunteer, "DELIVERY_CONFIRMED", "ASSIGNMENT", a.getId(), "Verified delivery OTP");
    broadcastTracking(a, false);

    return DtoMapper.toAssignmentView(a, false, false, true);
  }

  @PatchMapping("/{id:\\d+}/release")
  @Transactional
  public AssignmentView release(@PathVariable Long id, Authentication auth) {
    User volunteer = currentUser.require(auth);
    VolunteerAssignment snapshot = assignments.findById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    DonationRequest r = requests.findWithLockById(snapshot.getRequest().getId())
        .orElseThrow(() -> ApiException.notFound("Request not found"));
    VolunteerAssignment a = assignments.findWithLockById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    if (a.getVolunteer() == null || !a.getVolunteer().getId().equals(volunteer.getId())) {
      throw ApiException.forbidden("Only the assigned volunteer can release this assignment");
    }
    if (!"ASSIGNED".equals(a.getStatus())) {
      throw ApiException.badRequest("Assignment cannot be released after pickup");
    }
    int declineCount = a.getVolunteerDeclineCount() + 1;
    a.setVolunteerDeclineCount(declineCount);
    a.setVolunteer(null);
    int maxDeclines = Math.max(1, settings.getInt("max_volunteer_declines", 3));
    boolean needsAlternative = declineCount >= maxDeclines;
    boolean offeredNext = false;
    if (!needsAlternative) {
      offeredNext = volunteerOffers.offerNext(a);
    }
    if (!offeredNext && declineCount >= maxDeclines) {
      needsAlternative = true;
    }
    if (needsAlternative) a.setStatus("AWAITING_ARRANGEMENT");
    else if (!offeredNext) needsAlternative = true;
    a.setTrackingActive(false);
    a.setTrackingStoppedAt(Instant.now());
    assignments.save(a);
    r.setStatus(needsAlternative ? "AWAITING_ARRANGEMENT" : "ACCEPTED");
    requests.save(r);

    volunteerProfiles.findByUser(volunteer).ifPresent(profile -> {
      if ("BUSY".equalsIgnoreCase(profile.getAvailabilityStatus())) {
        profile.setAvailabilityStatus("AVAILABLE");
        profile.setLastAvailabilityUpdate(Instant.now());
        volunteerProfiles.save(profile);
      }
    });

    String nextStatus = needsAlternative ? "AWAITING_ARRANGEMENT" : "ACCEPTED";
    statusHistory.record(a.getDonation(), r, "VOLUNTEER_ASSIGNED", nextStatus, volunteer,
        needsAlternative ? "Volunteer decline limit reached; alternative delivery is required" : "Volunteer released assignment back to pool");
    if (needsAlternative) {
      notifications.notify(r.getRecipient(),
          "Alternative delivery needed",
          "No volunteer accepted " + a.getDonation().getTitle() + ". Arrange self-pickup or donor delivery.",
          "WARNING",
          "/dashboard/recipient/requests");
      notifications.notify(a.getDonation().getDonor(),
          "Alternative delivery needed",
          "No volunteer accepted " + a.getDonation().getTitle() + ". Coordinate a delivery alternative with the recipient.",
          "WARNING",
          "/dashboard/donor/requests");
    }
    audit.log(volunteer, "ASSIGNMENT_RELEASED", "ASSIGNMENT", a.getId(), "Volunteer declined attempt " + declineCount);
    broadcastTracking(a, false);
    return DtoMapper.toAssignmentView(a, false, false, true);
  }

  @PatchMapping("/{id:\\d+}/cancel")
  @Transactional
  public AssignmentView cancel(@PathVariable Long id, Authentication auth, @RequestBody(required = false) CancelRequest body) {
    User volunteer = currentUser.require(auth);
    VolunteerAssignment a = assignments.findWithLockById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    DonationRequest r = requests.findWithLockById(a.getRequest().getId()).orElseThrow(() -> ApiException.notFound("Request not found"));
    if (a.getVolunteer() == null || !a.getVolunteer().getId().equals(volunteer.getId())) {
      throw ApiException.forbidden("Only the assigned volunteer can cancel this delivery");
    }
    if (!List.of("ASSIGNED", "PICKED_UP").contains(a.getStatus())) {
      throw ApiException.badRequest("This assignment cannot be cancelled in status " + a.getStatus());
    }
    String reason = body != null && body.reason() != null && !body.reason().isBlank()
        ? body.reason().trim() : "Cancelled by volunteer";
    a.setStatus("CANCELLED");
    a.setNotes(reason);
    a.setTrackingActive(false);
    a.setTrackingStoppedAt(Instant.now());
    assignments.save(a);
    r.setStatus("AWAITING_ARRANGEMENT");
    requests.save(r);
    volunteerProfiles.findByUser(volunteer).ifPresent(profile -> {
      if ("BUSY".equalsIgnoreCase(profile.getAvailabilityStatus())) {
        profile.setAvailabilityStatus("AVAILABLE");
        profile.setLastAvailabilityUpdate(Instant.now());
        volunteerProfiles.save(profile);
      }
    });
    statusHistory.record(a.getDonation(), r, "VOLUNTEER_ASSIGNED", "AWAITING_ARRANGEMENT", volunteer,
        "Volunteer cancelled delivery: " + reason);
    notifications.notify(a.getDonation().getDonor(), "Delivery cancelled",
        volunteer.getName() + " cancelled " + a.getDonation().getTitle() + ". Reason: " + reason,
        "WARNING", "/dashboard/donor/requests");
    notifications.notify(r.getRecipient(), "Delivery cancelled",
        "The volunteer cancelled " + a.getDonation().getTitle() + ". Please arrange an alternative.",
        "WARNING", "/dashboard/recipient/requests");
    audit.log(volunteer, "ASSIGNMENT_CANCELLED", "ASSIGNMENT", a.getId(), reason);
    broadcastTracking(a, false);
    return DtoMapper.toAssignmentView(a, false, false, true);
  }

  @PatchMapping("/{id:\\d+}/location/start")
  @Transactional
  public Map<String, Object> startLocationSharing(@PathVariable Long id, Authentication auth) {
    User volunteer = currentUser.require(auth);
    VolunteerAssignment a = assignments.findWithLockById(id)
        .orElseThrow(() -> ApiException.notFound("Assignment not found"));
    if (a.getVolunteer() == null || !a.getVolunteer().getId().equals(volunteer.getId())) {
      throw ApiException.forbidden("Only the assigned volunteer can start live location sharing");
    }
    if (!List.of("ASSIGNED", "PICKED_UP").contains(a.getStatus())) {
      throw ApiException.badRequest("Location sharing is only available during active deliveries");
    }
    if (!a.isTrackingActive()) {
      a.setTrackingActive(true);
      a.setTrackingStartedAt(Instant.now());
      a.setTrackingStoppedAt(null);
      assignments.save(a);
    }
    broadcastTracking(a, true);
    return Map.of("sharing", true, "startedAt", a.getTrackingStartedAt());
  }

  @PostMapping("/{id:\\d+}/location")
  @Transactional
  public Map<String, Object> shareLocation(@PathVariable Long id, Authentication auth, @RequestBody LocationRequest body) {
    User volunteer = currentUser.require(auth);
    VolunteerAssignment a = assignments.findById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    if (a.getVolunteer() == null || !a.getVolunteer().getId().equals(volunteer.getId())) {
      throw ApiException.forbidden("Only the assigned volunteer can share live location");
    }
    if (!List.of("ASSIGNED", "PICKED_UP").contains(a.getStatus())) {
      throw ApiException.badRequest("Location sharing is only available during active deliveries");
    }
    if (!a.isTrackingActive()) {
      throw ApiException.badRequest("Start live location sharing before sending GPS updates");
    }
    if (body == null || body.latitude() == null || body.longitude() == null) {
      throw ApiException.badRequest("Latitude and longitude are required");
    }
    if (body.latitude().doubleValue() < -90 || body.latitude().doubleValue() > 90
        || body.longitude().doubleValue() < -180 || body.longitude().doubleValue() > 180) {
      throw ApiException.badRequest("Invalid latitude or longitude");
    }
    if (body.accuracyMeters() != null
        && (body.accuracyMeters().compareTo(BigDecimal.ZERO) < 0
            || body.accuracyMeters().compareTo(new BigDecimal("5000")) > 0)) {
      throw ApiException.badRequest("GPS accuracy reading is outside the supported range");
    }
    DeliveryLocationUpdate update = new DeliveryLocationUpdate();
    update.setAssignment(a);
    update.setVolunteer(volunteer);
    update.setLatitude(body.latitude());
    update.setLongitude(body.longitude());
    update.setAccuracyMeters(body.accuracyMeters());
    locationUpdates.save(update);
    broadcastTracking(a, true);
    return Map.of("recordedAt", update.getRecordedAt(), "sharing", true);
  }

  @PatchMapping("/{id:\\d+}/location/stop")
  @Transactional
  public Map<String, Object> stopLocationSharing(@PathVariable Long id, Authentication auth) {
    User volunteer = currentUser.require(auth);
    VolunteerAssignment a = assignments.findById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    if (a.getVolunteer() == null || !a.getVolunteer().getId().equals(volunteer.getId())) {
      throw ApiException.forbidden("Only the assigned volunteer can stop location sharing");
    }
    a.setTrackingActive(false);
    a.setTrackingStoppedAt(Instant.now());
    assignments.save(a);
    broadcastTracking(a, false);
    return Map.of("sharing", false);
  }

  @GetMapping("/{id:\\d+}/location")
  @Transactional(readOnly = true)
  public Map<String, Object> latestLocation(@PathVariable Long id, Authentication auth) {
    User user = currentUser.require(auth);
    VolunteerAssignment a = assignments.findById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    boolean authorized = a.getDonation().getDonor().getId().equals(user.getId())
        || a.getRequest().getRecipient().getId().equals(user.getId())
        || (a.getVolunteer() != null && a.getVolunteer().getId().equals(user.getId()));
    if (!authorized) throw ApiException.forbidden("Not authorized to view delivery location");
    return trackingSnapshot(a, a.isTrackingActive());
  }

  @PostMapping("/{id:\\d+}/incident")
  @Transactional
  public Map<String, Object> reportIncident(@PathVariable Long id, Authentication auth, @RequestBody IncidentRequest body) {
    User reporter = currentUser.require(auth);
    VolunteerAssignment a = assignments.findById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    if (body == null || body.incidentType() == null || body.incidentType().isBlank()
        || body.description() == null || body.description().isBlank()) {
      throw ApiException.badRequest("Incident type and description are required");
    }
    boolean authorized = a.getDonation().getDonor().getId().equals(reporter.getId())
        || a.getRequest().getRecipient().getId().equals(reporter.getId())
        || (a.getVolunteer() != null && a.getVolunteer().getId().equals(reporter.getId()));
    if (!authorized) throw ApiException.forbidden("Not authorized to report this delivery incident");
    DeliveryIncident incident = new DeliveryIncident();
    incident.setAssignment(a);
    incident.setReporter(reporter);
    incident.setIncidentType(body.incidentType().trim());
    incident.setDescription(body.description().trim());
    incidents.save(incident);
    audit.log(reporter, "DELIVERY_INCIDENT_REPORTED", "ASSIGNMENT", a.getId(), body.incidentType());
    return Map.of("id", incident.getId(), "status", incident.getStatus(), "createdAt", incident.getCreatedAt());
  }

  @PostMapping("/{id:\\d+}/feedback")
  @Transactional
  public Map<String, Object> submitFeedback(@PathVariable Long id, Authentication auth, @RequestBody FeedbackRequest body) {
    User from = currentUser.require(auth);
    VolunteerAssignment a = assignments.findById(id).orElseThrow(() -> ApiException.notFound("Assignment not found"));
    if (!"COMPLETED".equals(a.getStatus())) {
      throw ApiException.badRequest("Feedback can only be submitted after delivery completion");
    }
    if (body == null || body.rating() == null || body.rating() < 1 || body.rating() > 5) {
      throw ApiException.badRequest("Rating must be between 1 and 5");
    }
    boolean authorized = a.getDonation().getDonor().getId().equals(from.getId())
        || a.getRequest().getRecipient().getId().equals(from.getId());
    if (!authorized) throw ApiException.forbidden("Only the donor or recipient can submit delivery feedback");
    if (a.getVolunteer() == null) throw ApiException.badRequest("This delivery has no volunteer");
    Feedback feedback = new Feedback();
    feedback.setDonation(a.getDonation());
    feedback.setFromUser(from);
    feedback.setToUser(a.getVolunteer());
    feedback.setRating(body.rating());
    feedback.setComment(body.comment());
    feedbacks.save(feedback);
    return Map.of("rating", feedback.getRating(), "createdAt", feedback.getCreatedAt());
  }

  private void broadcastTracking(VolunteerAssignment assignment, boolean sharing) {
    messagingTemplate.convertAndSend(
        "/topic/tracking/" + assignment.getId(),
        trackingSnapshot(assignment, sharing)
    );
  }

  private Map<String, Object> trackingSnapshot(VolunteerAssignment assignment, boolean sharing) {
    Map<String, Object> snapshot = new LinkedHashMap<>();
    snapshot.put("assignmentId", assignment.getId());
    snapshot.put("status", assignment.getStatus());
    snapshot.put("sharing", sharing);
    snapshot.put("volunteerName", assignment.getVolunteer() != null ? assignment.getVolunteer().getName() : null);
    snapshot.put("volunteerId", assignment.getVolunteer() != null ? assignment.getVolunteer().getId() : null);

    Donation donation = assignment.getDonation();
    DonationRequest request = assignment.getRequest();
    snapshot.put("pickupLatitude", donation.getPickupLatitude());
    snapshot.put("pickupLongitude", donation.getPickupLongitude());
    snapshot.put("pickupAddress", donation.getPickupAddress());
    snapshot.put("deliveryLatitude", request.getRecipient().getLatitude());
    snapshot.put("deliveryLongitude", request.getRecipient().getLongitude());
    snapshot.put("deliveryAddress", request.getRecipient().getAddress());

    locationUpdates.findByAssignmentOrderByRecordedAtDesc(assignment).stream().findFirst()
        .ifPresent(location -> {
          snapshot.put("latitude", location.getLatitude());
          snapshot.put("longitude", location.getLongitude());
          snapshot.put("accuracyMeters",
              location.getAccuracyMeters() != null ? location.getAccuracyMeters() : BigDecimal.ZERO);
          snapshot.put("recordedAt", location.getRecordedAt());
        });
    if (!snapshot.containsKey("recordedAt")) snapshot.put("recordedAt", null);
    return snapshot;
  }

  private String generateOtp() {
    return String.format("%06d", RANDOM.nextInt(1_000_000));
  }

  public record OtpRequest(String otp) {}
  public record DeclineRequest(String reason) {}
  public record CancelRequest(String reason) {}
  public record LocationRequest(BigDecimal latitude, BigDecimal longitude, BigDecimal accuracyMeters) {}
  public record IncidentRequest(String incidentType, String description) {}
  public record FeedbackRequest(Integer rating, String comment) {}
}
