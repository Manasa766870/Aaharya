package com.aaharya.controller;

import com.aaharya.dto.response.ApiDtos.RequestView;
import com.aaharya.entity.*;
import com.aaharya.exception.ApiException;
import com.aaharya.mapper.DtoMapper;
import com.aaharya.repository.*;
import com.aaharya.service.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/requests")
public class RequestController {
  private static final SecureRandom RANDOM = new SecureRandom();
  private static final List<String> OPEN_REQUEST_STATUSES =
      List.of("ACCEPTED", "VOLUNTEER_ASSIGNED", "PICKED_UP", "DELIVERED");

  private final DonationRepository donations;
  private final DonationRequestRepository requests;
  private final VolunteerAssignmentRepository assignments;
  private final CurrentUserService currentUser;
  private final StatusHistoryService statusHistory;
  private final NotificationService notifications;
  private final SmartMatchingService smartMatching;
  private final SettingsService settings;
  private final AuditService audit;
  private final VolunteerProfileRepository volunteerProfiles;
  private final VolunteerOfferService volunteerOffers;
  private final SimpMessagingTemplate messagingTemplate;
  private final PasswordEncoder passwordEncoder;

  public RequestController(
      DonationRepository donations,
      DonationRequestRepository requests,
      VolunteerAssignmentRepository assignments,
      CurrentUserService currentUser,
      StatusHistoryService statusHistory,
      NotificationService notifications,
      SmartMatchingService smartMatching,
      SettingsService settings,
      AuditService audit,
      VolunteerProfileRepository volunteerProfiles,
      VolunteerOfferService volunteerOffers,
      SimpMessagingTemplate messagingTemplate,
      PasswordEncoder passwordEncoder
  ) {
    this.donations = donations;
    this.requests = requests;
    this.assignments = assignments;
    this.currentUser = currentUser;
    this.statusHistory = statusHistory;
    this.notifications = notifications;
    this.smartMatching = smartMatching;
    this.settings = settings;
    this.audit = audit;
    this.volunteerProfiles = volunteerProfiles;
    this.volunteerOffers = volunteerOffers;
    this.messagingTemplate = messagingTemplate;
    this.passwordEncoder = passwordEncoder;
  }

  @PostMapping
  @Transactional
  public ResponseEntity<RequestView> create(Authentication auth, @Valid @RequestBody CreateRequest req) {
    User recipient = currentUser.require(auth);
    if (recipient.getRole() != UserRole.RECIPIENT) {
      throw ApiException.forbidden("Only recipient organizations can request food");
    }
    if (settings.getBoolean("require_verification_for_requests", false) && !recipient.isVerified()) {
      throw ApiException.forbidden("Your organization must be verified by an admin before requesting food");
    }
    Donation donation = donations.findWithLockById(req.donationId())
        .orElseThrow(() -> ApiException.notFound("Donation not found"));

    if (!"POSTED".equals(donation.getStatus())) {
      throw ApiException.badRequest("This donation is no longer available for requests");
    }
    if (smartMatching.isExpired(donation)) {
      throw ApiException.badRequest("This donation has passed its collection deadline");
    }
    if (req.quantity().compareTo(donation.getAvailableQuantity()) > 0) {
      throw ApiException.badRequest("Requested quantity exceeds available quantity (" + donation.getAvailableQuantity() + " " + donation.getUnit() + ")");
    }
    boolean duplicate = requests.existsByDonationAndRecipientAndStatusIn(
        donation, recipient, List.of("REQUESTED", "ACCEPTED", "VOLUNTEER_ASSIGNED", "PICKED_UP", "DELIVERED")
    );
    if (duplicate) {
      throw ApiException.conflict("You already have an active request for this donation");
    }

    DonationRequest dr = new DonationRequest();
    dr.setDonation(donation);
    dr.setRecipient(recipient);
    dr.setQuantity(req.quantity());
    dr.setStatus("REQUESTED");
    dr.setNotes(req.notes() != null && !req.notes().isBlank() ? req.notes().trim() : null);
    DonationRequest saved = requests.save(dr);

    statusHistory.record(donation, saved, donation.getStatus(), "REQUESTED", recipient,
        "Requested " + saved.getQuantity() + " " + donation.getUnit() + " by " + recipientLabel(recipient));
    notifications.notify(donation.getDonor(),
        "New food request",
        recipientLabel(recipient) + " requested " + saved.getQuantity() + " " + donation.getUnit() + " of " + donation.getTitle(),
        "REQUEST",
        "/dashboard/donor/requests");
    audit.log(recipient, "REQUEST_CREATED", "REQUEST", saved.getId(), "Requested " + saved.getQuantity() + " of donation #" + donation.getId());

    return ResponseEntity.status(HttpStatus.CREATED).body(DtoMapper.toRequestView(saved, null));
  }

  @GetMapping("/my")
  @Transactional(readOnly = true)
  public List<RequestView> myRequests(Authentication auth) {
    User recipient = currentUser.require(auth);
    if (recipient.getRole() != UserRole.RECIPIENT && recipient.getRole() != UserRole.ADMIN) {
      throw ApiException.forbidden("Only recipient organizations can view their requests");
    }
    return requests.findByRecipientOrderByCreatedAtDesc(recipient).stream()
        .map(r -> DtoMapper.toRequestView(r, assignments.findByRequest(r).orElse(null),
            recipient.getRole() == UserRole.RECIPIENT, recipient.getRole() == UserRole.RECIPIENT))
        .toList();
  }

  @GetMapping("/incoming")
  @Transactional(readOnly = true)
  public List<RequestView> incoming(Authentication auth) {
    User donor = currentUser.require(auth);
    if (donor.getRole() != UserRole.DONOR && donor.getRole() != UserRole.ADMIN) {
      throw ApiException.forbidden("Only donors can view incoming requests");
    }
    return requests.findByDonationDonorOrderByCreatedAtDesc(donor).stream()
        .map(r -> DtoMapper.toRequestView(r, assignments.findByRequest(r).orElse(null),
            donor.getRole() == UserRole.DONOR, false))
        .toList();
  }

  @PatchMapping("/{id:\\d+}/refresh-pickup-otp")
  @Transactional
  public RequestView refreshPickupOtp(@PathVariable Long id, Authentication auth) {
    User donor = currentUser.require(auth);
    DonationRequest request = requests.findWithLockById(id)
        .orElseThrow(() -> ApiException.notFound("Request not found"));
    if (donor.getRole() != UserRole.ADMIN
        && (donor.getRole() != UserRole.DONOR || !request.getDonation().getDonor().getId().equals(donor.getId()))) {
      throw ApiException.forbidden("Only the donation owner can refresh the pickup code");
    }
    VolunteerAssignment assignment = assignments.findWithLockByRequest(request)
        .orElseThrow(() -> ApiException.badRequest("This request has no volunteer assignment"));
    if (!"AVAILABLE".equals(assignment.getStatus()) && !"ASSIGNED".equals(assignment.getStatus())) {
      throw ApiException.badRequest("The pickup code can only be refreshed before pickup");
    }
    if (request.getDonation().getCollectionDeadline() != null
        && !request.getDonation().getCollectionDeadline().isAfter(Instant.now())) {
      throw ApiException.badRequest("The collection deadline has passed");
    }
    String pickupOtp = generateOtp();
    assignment.setPickupOtpHash(passwordEncoder.encode(pickupOtp));
    assignment.setPickupOtp(null);
    assignment.setPickupOtpExpiresAt(pickupOtpExpiry(request.getDonation()));
    assignments.save(assignment);
    notifications.notify(request.getDonation().getDonor(), "Pickup code refreshed",
        "A new pickup code was generated for " + request.getDonation().getTitle() + ": " + pickupOtp,
        "WARNING", "/dashboard/donor/requests");
    audit.log(donor, "PICKUP_OTP_REFRESHED", "REQUEST", request.getId(), "Refreshed pickup verification code");
    return DtoMapper.toRequestView(request, assignment, donor.getRole() == UserRole.DONOR ? pickupOtp : null, null);
  }

  @PatchMapping("/{id:\\d+}/refresh-delivery-otp")
  @Transactional
  public RequestView refreshDeliveryOtp(@PathVariable Long id, Authentication auth) {
    User recipient = currentUser.require(auth);
    DonationRequest request = requests.findWithLockById(id)
        .orElseThrow(() -> ApiException.notFound("Request not found"));
    if (recipient.getRole() != UserRole.ADMIN
        && (recipient.getRole() != UserRole.RECIPIENT || !request.getRecipient().getId().equals(recipient.getId()))) {
      throw ApiException.forbidden("Only the requesting organization can refresh the delivery code");
    }
    VolunteerAssignment assignment = assignments.findWithLockByRequest(request)
        .orElseThrow(() -> ApiException.badRequest("This request has no volunteer assignment"));
    if (!"PICKED_UP".equals(assignment.getStatus())) {
      throw ApiException.badRequest("The delivery code can only be refreshed after pickup");
    }
    String deliveryOtp = generateOtp();
    assignment.setDeliveryOtpHash(passwordEncoder.encode(deliveryOtp));
    assignment.setDeliveryOtp(null);
    assignment.setDeliveryOtpExpiresAt(Instant.now().plusSeconds(settings.getInt("delivery_otp_validity_minutes", 60) * 60L));
    assignments.save(assignment);
    notifications.notify(request.getRecipient(), "Delivery code refreshed",
        "A new delivery code was generated for " + request.getDonation().getTitle() + ": " + deliveryOtp,
        "WARNING", "/dashboard/recipient/tracking");
    audit.log(recipient, "DELIVERY_OTP_REFRESHED", "REQUEST", request.getId(), "Refreshed delivery verification code");
    return DtoMapper.toRequestView(request, assignment, null, recipient.getRole() == UserRole.RECIPIENT ? deliveryOtp : null);
  }

  @PatchMapping("/{id:\\d+}/approve")
  @Transactional
  public RequestView approve(@PathVariable Long id, Authentication auth) {
    User donor = currentUser.require(auth);
    DonationRequest dr = requests.findWithLockById(id).orElseThrow(() -> ApiException.notFound("Request not found"));
    Donation donation = donations.findWithLockById(dr.getDonation().getId())
        .orElseThrow(() -> ApiException.notFound("Donation not found"));

    if (donor.getRole() != UserRole.ADMIN && !donation.getDonor().getId().equals(donor.getId())) {
      throw ApiException.forbidden("Only the donation owner can approve this request");
    }
    if (smartMatching.isExpired(donation)) {
      throw ApiException.badRequest("This donation has passed its collection deadline");
    }
    if (!"REQUESTED".equals(dr.getStatus())) {
      throw ApiException.badRequest("Request is already " + dr.getStatus());
    }
    if (dr.getQuantity().compareTo(donation.getAvailableQuantity()) > 0) {
      throw ApiException.badRequest("Insufficient remaining quantity to approve this request");
    }

    donation.setAvailableQuantity(donation.getAvailableQuantity().subtract(dr.getQuantity()));
    if (donation.getAvailableQuantity().compareTo(BigDecimal.ZERO) == 0) {
      donation.setStatus("ACCEPTED");
    }
    donations.save(donation);

    dr.setStatus("ACCEPTED");
    requests.save(dr);

    // Create volunteer assignment pool entry with OTPs
    VolunteerAssignment a = new VolunteerAssignment();
    a.setRequest(dr);
    a.setDonation(donation);
    a.setStatus("AVAILABLE");
    String pickupOtp = generateOtp();
    a.setPickupOtpHash(passwordEncoder.encode(pickupOtp));
    a.setPickupOtp(null);
    a.setDeliveryOtpHash(null);
    a.setDeliveryOtp(null);
    a.setPickupOtpExpiresAt(pickupOtpExpiry(donation));
    a.setDeliveryOtpExpiresAt(null);
    VolunteerAssignment savedAssignment = assignments.save(a);
    volunteerOffers.offerNext(savedAssignment);

    statusHistory.record(donation, dr, "REQUESTED", "ACCEPTED", donor,
        "Approved " + dr.getQuantity() + " " + donation.getUnit() + " for " + recipientLabel(dr.getRecipient()));
    notifications.notify(donor,
        "Pickup code ready",
        "Your pickup code for " + donation.getTitle() + " is " + pickupOtp + ". Share it with the assigned volunteer only.",
        "INFO",
        "/dashboard/donor/requests");
    notifications.notify(dr.getRecipient(),
        "Request approved!",
        "Your request for " + dr.getQuantity() + " " + donation.getUnit() + " of " + donation.getTitle() + " was approved. The delivery code will be sent when the volunteer picks up the food.",
        "SUCCESS",
        "/dashboard/recipient/approved");
    audit.log(donor, "REQUEST_APPROVED", "REQUEST", dr.getId(), "Reserved " + dr.getQuantity() + " " + donation.getUnit());

    return DtoMapper.toRequestView(
        dr,
        savedAssignment,
        donor.getRole() == UserRole.DONOR ? pickupOtp : null,
        null
    );
  }

  @PatchMapping("/{id:\\d+}/reject")
  @Transactional
  public RequestView reject(@PathVariable Long id, Authentication auth, @RequestBody(required = false) RejectRequest body) {
    User donor = currentUser.require(auth);
    DonationRequest dr = requests.findWithLockById(id).orElseThrow(() -> ApiException.notFound("Request not found"));
    Donation donation = dr.getDonation();

    if (donor.getRole() != UserRole.ADMIN && !donation.getDonor().getId().equals(donor.getId())) {
      throw ApiException.forbidden("Only the donation owner can reject this request");
    }
    if (!"REQUESTED".equals(dr.getStatus())) {
      throw ApiException.badRequest("Request is already " + dr.getStatus());
    }

    dr.setStatus("REJECTED");
    dr.setRejectionReason(body != null && body.reason() != null && !body.reason().isBlank() ? body.reason().trim() : "Unable to fulfill at this time");
    requests.save(dr);

    statusHistory.record(donation, dr, "REQUESTED", "REJECTED", donor, "Request rejected: " + dr.getRejectionReason());
    notifications.notify(dr.getRecipient(),
        "Request declined",
        "Your request for " + donation.getTitle() + " was declined. Reason: " + dr.getRejectionReason(),
        "WARNING",
        "/dashboard/recipient/requests");
    audit.log(donor, "REQUEST_REJECTED", "REQUEST", dr.getId(), dr.getRejectionReason());

    return DtoMapper.toRequestView(dr, null);
  }

  @PatchMapping("/{id:\\d+}/confirm-received")
  @Transactional
  public RequestView confirmReceived(@PathVariable Long id, Authentication auth, @RequestBody(required = false) ConfirmReceivedRequest body) {
    User recipient = currentUser.require(auth);
    DonationRequest dr = requests.findWithLockById(id).orElseThrow(() -> ApiException.notFound("Request not found"));
    Donation donation = donations.findWithLockById(dr.getDonation().getId()).orElseThrow();

    if (recipient.getRole() != UserRole.ADMIN && !dr.getRecipient().getId().equals(recipient.getId())) {
      throw ApiException.forbidden("Only the requesting organization can confirm receipt");
    }
    if (!"DELIVERED".equals(dr.getStatus())) {
      throw ApiException.badRequest("Food can only be confirmed after delivery is completed (current status: " + dr.getStatus() + ")");
    }

    dr.setStatus("COMPLETED");
    dr.setReceivedConfirmedAt(Instant.now());
    dr.setInspectionNotes(body != null && body.inspectionNotes() != null ? body.inspectionNotes().trim() : "Inspected and received in good condition");
    requests.save(dr);

    VolunteerAssignment a = assignments.findByRequest(dr).orElse(null);
    if (a != null) {
      a.setStatus("COMPLETED");
      a.setCompletedAt(Instant.now());
      a.setTrackingActive(false);
      a.setTrackingStoppedAt(Instant.now());
      assignments.save(a);
      messagingTemplate.convertAndSend("/topic/tracking/" + a.getId(),
          java.util.Map.of("assignmentId", a.getId(), "status", "COMPLETED", "sharing", false,
              "volunteerName", a.getVolunteer() != null ? a.getVolunteer().getName() : "",
              "recordedAt", java.time.Instant.now()));
      if (a.getVolunteer() != null) {
        volunteerProfiles.findByUser(a.getVolunteer()).ifPresent(profile -> {
          if ("BUSY".equalsIgnoreCase(profile.getAvailabilityStatus())) {
            profile.setAvailabilityStatus("AVAILABLE");
            profile.setLastAvailabilityUpdate(Instant.now());
            volunteerProfiles.save(profile);
          }
        });
      }
    }

    if (donation.getAvailableQuantity().compareTo(BigDecimal.ZERO) == 0
        && !requests.existsByDonationAndStatusIn(donation, OPEN_REQUEST_STATUSES)) {
      donation.setStatus("COMPLETED");
      donations.save(donation);
    }

    statusHistory.record(donation, dr, "DELIVERED", "COMPLETED", recipient, "Receipt confirmed after inspection");
    notifications.notify(donation.getDonor(),
        "Donation completed!",
        recipientLabel(recipient) + " confirmed receipt of " + dr.getQuantity() + " " + donation.getUnit() + " of " + donation.getTitle(),
        "SUCCESS",
        "/dashboard/donor/history");
    if (a != null && a.getVolunteer() != null) {
      notifications.notify(a.getVolunteer(),
          "Delivery confirmed",
          recipientLabel(recipient) + " confirmed receipt of " + donation.getTitle() + ". Thank you for helping!",
          "SUCCESS",
          "/dashboard/volunteer/completed");
    }
    audit.log(recipient, "DELIVERY_COMPLETED", "REQUEST", dr.getId(), "Confirmed receipt after inspection");

    return DtoMapper.toRequestView(dr, a, false, false);
  }

  private Instant pickupOtpExpiry(Donation donation) {
    Instant deadline = donation.getCollectionDeadline();
    if (deadline != null) return deadline;
    return Instant.now().plusSeconds(settings.getInt("delivery_otp_validity_minutes", 60) * 60L);
  }

  private String generateOtp() {
    return String.format("%06d", RANDOM.nextInt(1_000_000));
  }

  private String recipientLabel(User u) {
    return u.getOrganizationName() != null && !u.getOrganizationName().isBlank() ? u.getOrganizationName() : u.getName();
  }

  public record CreateRequest(
      @NotNull(message = "Donation ID is required") Long donationId,
      @NotNull(message = "Quantity is required") @Positive(message = "Quantity must be positive") BigDecimal quantity,
      String notes
  ) {}

  public record RejectRequest(String reason) {}
  public record ConfirmReceivedRequest(String inspectionNotes) {}
}
