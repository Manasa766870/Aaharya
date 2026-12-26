package com.aaharya.controller;

import com.aaharya.dto.response.ApiDtos.DeliveryArrangementView;
import com.aaharya.entity.*;
import com.aaharya.exception.ApiException;
import com.aaharya.mapper.DtoMapper;
import com.aaharya.repository.*;
import com.aaharya.service.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Optional;

@RestController
@RequestMapping("/api/delivery-arrangements")
public class DeliveryArrangementController {
  private static final SecureRandom RANDOM = new SecureRandom();

  private final DeliveryArrangementRepository arrangements;
  private final DonationRequestRepository requests;
  private final VolunteerAssignmentRepository assignments;
  private final CurrentUserService currentUser;
  private final NotificationService notifications;
  private final StatusHistoryService statusHistory;
  private final AuditService audit;
  private final PasswordEncoder passwordEncoder;
  private final SettingsService settings;

  public DeliveryArrangementController(
      DeliveryArrangementRepository arrangements,
      DonationRequestRepository requests,
      VolunteerAssignmentRepository assignments,
      CurrentUserService currentUser,
      NotificationService notifications,
      StatusHistoryService statusHistory,
      AuditService audit,
      PasswordEncoder passwordEncoder,
      SettingsService settings
  ) {
    this.arrangements = arrangements;
    this.requests = requests;
    this.assignments = assignments;
    this.currentUser = currentUser;
    this.notifications = notifications;
    this.statusHistory = statusHistory;
    this.audit = audit;
    this.passwordEncoder = passwordEncoder;
    this.settings = settings;
  }

  @PostMapping("/requests/{requestId:\\d+}/self-pickup")
  @Transactional
  @ResponseStatus(HttpStatus.CREATED)
  public DeliveryArrangementView createSelfPickup(
      @PathVariable Long requestId,
      Authentication auth,
      @Valid @RequestBody SelfPickupRequest body
  ) {
    User actor = currentUser.require(auth);
    DonationRequest request = requests.findWithLockById(requestId)
        .orElseThrow(() -> ApiException.notFound("Request not found"));
    requireRecipient(request, actor);
    requireAlternativeAvailable(request);
    Instant now = Instant.now();
    if (!body.collectionTime().isAfter(now)) {
      throw ApiException.badRequest("Collection time must be in the future");
    }
    Instant deadline = request.getDonation().getCollectionDeadline();
    if (deadline != null && body.collectionTime().isAfter(deadline)) {
      throw ApiException.badRequest("Collection time must be before the donation deadline");
    }

    DeliveryArrangement arrangement = reusableArrangement(request);
    String code = generateOtp();
    Instant expiresAt = pickupCodeExpiry(request.getDonation());
    arrangement.setRequest(request);
    arrangement.setMethod("NGO_SELF_PICKUP");
    arrangement.setStatus("CONFIRMED");
    arrangement.setRepresentativeName(body.representativeName().trim());
    arrangement.setInstructions(blankToNull(body.instructions()));
    arrangement.setEstimatedArrival(body.collectionTime());
    arrangement.setPickupOtpHash(passwordEncoder.encode(code));
    arrangement.setPickupOtpExpiresAt(expiresAt);
    arrangement.setConfirmedAt(Instant.now());
    arrangements.save(arrangement);

    VolunteerAssignment assignment = assignments.findWithLockByRequest(request).orElse(null);
    if (assignment != null) {
      assignment.setStatus("SELF_PICKUP");
      assignments.save(assignment);
    }
    String previousStatus = request.getStatus();
    request.setStatus("SELF_PICKUP");
    requests.save(request);

    Donation donation = request.getDonation();
    statusHistory.record(donation, request, previousStatus, "SELF_PICKUP", actor, "Recipient confirmed self-pickup");
    notifications.notify(donation.getDonor(),
        "Self-pickup arranged",
        body.representativeName().trim() + " will collect " + donation.getTitle() + " at " + body.collectionTime(),
        "INFO",
        "/dashboard/donor/requests");
    audit.log(actor, "SELF_PICKUP_CONFIRMED", "REQUEST", request.getId(), "Recipient arranged collection");
    return DtoMapper.toDeliveryArrangementView(arrangement, code);
  }

  @PostMapping("/requests/{requestId:\\d+}/donor-delivery")
  @Transactional
  @ResponseStatus(HttpStatus.CREATED)
  public DeliveryArrangementView offerDonorDelivery(
      @PathVariable Long requestId,
      Authentication auth,
      @Valid @RequestBody DonorDeliveryRequest body
  ) {
    User actor = currentUser.require(auth);
    DonationRequest request = requests.findWithLockById(requestId)
        .orElseThrow(() -> ApiException.notFound("Request not found"));
    requireDonor(request, actor);
    requireAlternativeAvailable(request);
    if (!body.estimatedArrival().isAfter(Instant.now())) {
      throw ApiException.badRequest("Estimated arrival must be in the future");
    }

    DeliveryArrangement arrangement = reusableArrangement(request);
    arrangement.setRequest(request);
    arrangement.setMethod("DONOR_DELIVERY");
    arrangement.setStatus("OFFERED");
    arrangement.setInstructions(body.instructions().trim());
    arrangement.setEstimatedArrival(body.estimatedArrival());
    arrangement.setPickupOtpHash(null);
    arrangement.setPickupOtpExpiresAt(null);
    arrangements.save(arrangement);

    VolunteerAssignment assignment = assignments.findWithLockByRequest(request).orElse(null);
    if (assignment != null) {
      assignment.setStatus("DONOR_DELIVERY");
      assignments.save(assignment);
    }
    String previousStatus = request.getStatus();
    request.setStatus("DONOR_DELIVERY_OFFERED");
    requests.save(request);

    User recipient = request.getRecipient();
    statusHistory.record(request.getDonation(), request, previousStatus, "DONOR_DELIVERY_OFFERED", actor,
        "Donor offered to arrange delivery");
    notifications.notify(recipient,
        "Delivery arrangement offered",
        "The donor can deliver " + request.getDonation().getTitle() + " by " + body.estimatedArrival() + ". Confirm or decline this arrangement.",
        "INFO",
        "/dashboard/recipient/requests");
    audit.log(actor, "DONOR_DELIVERY_OFFERED", "REQUEST", request.getId(), "Estimated arrival " + body.estimatedArrival());
    return DtoMapper.toDeliveryArrangementView(arrangement, null);
  }

  @GetMapping("/requests/{requestId:\\d+}")
  @Transactional(readOnly = true)
  public DeliveryArrangementView getForRequest(@PathVariable Long requestId, Authentication auth) {
    User actor = currentUser.require(auth);
    DonationRequest request = requests.findById(requestId)
        .orElseThrow(() -> ApiException.notFound("Request not found"));
    requireParticipant(request, actor);
    DeliveryArrangement arrangement = arrangements.findByRequest(request)
        .orElseThrow(() -> ApiException.notFound("Delivery arrangement not found"));
    return DtoMapper.toDeliveryArrangementView(arrangement, null);
  }

  @GetMapping("/{id:\\d+}")
  @Transactional(readOnly = true)
  public DeliveryArrangementView get(@PathVariable Long id, Authentication auth) {
    User actor = currentUser.require(auth);
    DeliveryArrangement arrangement = arrangements.findById(id)
        .orElseThrow(() -> ApiException.notFound("Delivery arrangement not found"));
    requireParticipant(arrangement.getRequest(), actor);
    return DtoMapper.toDeliveryArrangementView(arrangement, null);
  }

  @PatchMapping("/{id:\\d+}/confirm")
  @Transactional
  public DeliveryArrangementView confirmDonorDelivery(@PathVariable Long id, Authentication auth) {
    User actor = currentUser.require(auth);
    DeliveryArrangement snapshot = arrangements.findById(id)
        .orElseThrow(() -> ApiException.notFound("Delivery arrangement not found"));
    DonationRequest request = requests.findWithLockById(snapshot.getRequest().getId())
        .orElseThrow(() -> ApiException.notFound("Request not found"));
    requireRecipient(request, actor);
    DeliveryArrangement arrangement = arrangements.findWithLockById(id)
        .orElseThrow(() -> ApiException.notFound("Delivery arrangement not found"));
    if (!"DONOR_DELIVERY".equals(arrangement.getMethod()) || !"OFFERED".equals(arrangement.getStatus())) {
      throw ApiException.badRequest("This delivery offer is no longer awaiting confirmation");
    }

    arrangement.setStatus("CONFIRMED");
    arrangement.setConfirmedAt(Instant.now());
    request.setStatus("DONOR_DELIVERY");
    requests.save(request);
    arrangements.save(arrangement);
    statusHistory.record(request.getDonation(), request, "DONOR_DELIVERY_OFFERED", "DONOR_DELIVERY", actor,
        "Recipient confirmed donor-arranged delivery");
    notifications.notify(request.getDonation().getDonor(),
        "Delivery arrangement confirmed",
        request.getRecipient().getName() + " confirmed the donor-arranged delivery.",
        "SUCCESS",
        "/dashboard/donor/requests");
    return DtoMapper.toDeliveryArrangementView(arrangement, null);
  }

  @PatchMapping("/{id:\\d+}/decline")
  @Transactional
  public DeliveryArrangementView declineDonorDelivery(@PathVariable Long id, Authentication auth) {
    User actor = currentUser.require(auth);
    DeliveryArrangement snapshot = arrangements.findById(id)
        .orElseThrow(() -> ApiException.notFound("Delivery arrangement not found"));
    DonationRequest request = requests.findWithLockById(snapshot.getRequest().getId())
        .orElseThrow(() -> ApiException.notFound("Request not found"));
    requireRecipient(request, actor);
    DeliveryArrangement arrangement = arrangements.findWithLockById(id)
        .orElseThrow(() -> ApiException.notFound("Delivery arrangement not found"));
    if (!"DONOR_DELIVERY".equals(arrangement.getMethod()) || !"OFFERED".equals(arrangement.getStatus())) {
      throw ApiException.badRequest("This delivery offer can no longer be declined");
    }

    arrangement.setStatus("AWAITING_ARRANGEMENT");
    request.setStatus("AWAITING_ARRANGEMENT");
    requests.save(request);
    arrangements.save(arrangement);
    VolunteerAssignment assignment = assignments.findWithLockByRequest(request).orElse(null);
    if (assignment != null) {
      assignment.setStatus("AVAILABLE");
      assignments.save(assignment);
    }
    statusHistory.record(request.getDonation(), request, "DONOR_DELIVERY_OFFERED", "AWAITING_ARRANGEMENT", actor,
        "Recipient declined donor-arranged delivery");
    notifications.notify(request.getDonation().getDonor(),
        "Delivery arrangement declined",
        "The recipient declined the proposed delivery. Choose another arrangement or contact the recipient.",
        "WARNING",
        "/dashboard/donor/requests");
    return DtoMapper.toDeliveryArrangementView(arrangement, null);
  }

  @PatchMapping("/{id:\\d+}/verify-pickup")
  @Transactional
  public DeliveryArrangementView verifySelfPickup(
      @PathVariable Long id,
      Authentication auth,
      @Valid @RequestBody PickupCodeRequest body
  ) {
    User actor = currentUser.require(auth);
    DeliveryArrangement snapshot = arrangements.findById(id)
        .orElseThrow(() -> ApiException.notFound("Delivery arrangement not found"));
    DonationRequest request = requests.findWithLockById(snapshot.getRequest().getId())
        .orElseThrow(() -> ApiException.notFound("Request not found"));
    requireDonor(request, actor);
    DeliveryArrangement arrangement = arrangements.findWithLockById(id)
        .orElseThrow(() -> ApiException.notFound("Delivery arrangement not found"));
    if (!"NGO_SELF_PICKUP".equals(arrangement.getMethod()) || !"CONFIRMED".equals(arrangement.getStatus())) {
      throw ApiException.badRequest("This self-pickup is not awaiting collection");
    }
    if (arrangement.getPickupOtpExpiresAt() == null || !Instant.now().isBefore(arrangement.getPickupOtpExpiresAt())) {
      throw ApiException.badRequest("The pickup code has expired");
    }
    if (arrangement.getPickupOtpHash() == null || !passwordEncoder.matches(body.code().trim(), arrangement.getPickupOtpHash())) {
      throw ApiException.badRequest("Invalid pickup code");
    }

    arrangement.setPickupOtpHash(null);
    VolunteerAssignment assignment = assignments.findWithLockByRequest(request).orElse(null);
    if (assignment != null) {
      assignment.setStatus("DELIVERED");
      assignment.setDeliveredAt(Instant.now());
      assignments.save(assignment);
    }
    arrangement.setStatus("DELIVERED");
    arrangement.setDeliveredAt(Instant.now());
    request.setStatus("DELIVERED");
    requests.save(request);
    arrangements.save(arrangement);
    statusHistory.record(request.getDonation(), request, "SELF_PICKUP", "DELIVERED", actor,
        "Self-pickup verified by donor");
    notifications.notify(request.getRecipient(),
        "Food collected",
        "The donor verified collection of " + request.getDonation().getTitle() + ". Confirm receipt in your dashboard.",
        "SUCCESS",
        "/dashboard/recipient/requests");
    audit.log(actor, "SELF_PICKUP_VERIFIED", "DELIVERY_ARRANGEMENT", arrangement.getId(), "Pickup code verified");
    return DtoMapper.toDeliveryArrangementView(arrangement, null);
  }

  @PatchMapping("/{id:\\d+}/mark-delivered")
  @Transactional
  public DeliveryArrangementView markDonorDeliveryComplete(@PathVariable Long id, Authentication auth) {
    User actor = currentUser.require(auth);
    DeliveryArrangement snapshot = arrangements.findById(id)
        .orElseThrow(() -> ApiException.notFound("Delivery arrangement not found"));
    DonationRequest request = requests.findWithLockById(snapshot.getRequest().getId())
        .orElseThrow(() -> ApiException.notFound("Request not found"));
    requireDonor(request, actor);
    DeliveryArrangement arrangement = arrangements.findWithLockById(id)
        .orElseThrow(() -> ApiException.notFound("Delivery arrangement not found"));
    if (!"DONOR_DELIVERY".equals(arrangement.getMethod()) || !"CONFIRMED".equals(arrangement.getStatus())) {
      throw ApiException.badRequest("This donor delivery is not ready to be marked delivered");
    }

    arrangement.setStatus("DELIVERED");
    arrangement.setDeliveredAt(Instant.now());
    VolunteerAssignment assignment = assignments.findWithLockByRequest(request).orElse(null);
    if (assignment != null) {
      assignment.setStatus("DELIVERED");
      assignment.setDeliveredAt(Instant.now());
      assignments.save(assignment);
    }
    request.setStatus("DELIVERED");
    requests.save(request);
    arrangements.save(arrangement);
    statusHistory.record(request.getDonation(), request, "DONOR_DELIVERY", "DELIVERED", actor,
        "Donor marked delivery as arrived; recipient confirmation is pending");
    notifications.notify(request.getRecipient(),
        "Food delivered",
        "The donor marked " + request.getDonation().getTitle() + " as delivered. Inspect and confirm receipt.",
        "SUCCESS",
        "/dashboard/recipient/requests");
    return DtoMapper.toDeliveryArrangementView(arrangement, null);
  }

  private void requireAlternativeAvailable(DonationRequest request) {
    if (!"ACCEPTED".equals(request.getStatus()) && !"AWAITING_ARRANGEMENT".equals(request.getStatus())) {
      throw ApiException.badRequest("Alternative delivery can only be arranged for an approved, undelivered request");
    }
    if (request.getDonation().getCollectionDeadline() != null
        && request.getDonation().getCollectionDeadline().isBefore(Instant.now())) {
      throw ApiException.badRequest("The collection deadline has passed");
    }
    VolunteerAssignment assignment = assignments.findByRequest(request).orElse(null);
    if (assignment != null && !"AVAILABLE".equals(assignment.getStatus())
        && !"EXPIRED".equals(assignment.getStatus())
        && !"AWAITING_ARRANGEMENT".equals(assignment.getStatus())) {
      throw ApiException.conflict("A volunteer or another delivery method is already assigned");
    }
  }

  private DeliveryArrangement reusableArrangement(DonationRequest request) {
    Optional<DeliveryArrangement> existing = arrangements.findByRequest(request);
    if (existing.isEmpty()) return new DeliveryArrangement();
    DeliveryArrangement arrangement = existing.get();
    if (!"AWAITING_ARRANGEMENT".equals(arrangement.getStatus()) && !"CANCELLED".equals(arrangement.getStatus())) {
      throw ApiException.conflict("A delivery arrangement already exists for this request");
    }
    return arrangement;
  }

  private Instant pickupCodeExpiry(Donation donation) {
    Instant deadline = donation.getCollectionDeadline();
    if (deadline != null) return deadline;
    return Instant.now().plusSeconds(settings.getInt("delivery_otp_validity_minutes", 60) * 60L);
  }

  private void requireRecipient(DonationRequest request, User actor) {
    if (actor.getRole() != UserRole.ADMIN && !request.getRecipient().getId().equals(actor.getId())) {
      throw ApiException.forbidden("Only the requesting organization can perform this action");
    }
  }

  private void requireDonor(DonationRequest request, User actor) {
    if (actor.getRole() != UserRole.ADMIN && !request.getDonation().getDonor().getId().equals(actor.getId())) {
      throw ApiException.forbidden("Only the donor can perform this action");
    }
  }

  private void requireParticipant(DonationRequest request, User actor) {
    if (actor.getRole() != UserRole.ADMIN
        && !request.getRecipient().getId().equals(actor.getId())
        && !request.getDonation().getDonor().getId().equals(actor.getId())) {
      throw ApiException.forbidden("Only the donor, recipient, or admin can view this arrangement");
    }
  }

  private String generateOtp() {
    return String.format("%06d", RANDOM.nextInt(1_000_000));
  }

  private String blankToNull(String value) {
    return value == null || value.isBlank() ? null : value.trim();
  }

  public record SelfPickupRequest(
      @NotBlank(message = "Collecting representative is required") String representativeName,
      @NotNull(message = "Collection time is required") Instant collectionTime,
      String instructions
  ) {}

  public record DonorDeliveryRequest(
      @NotBlank(message = "Delivery instructions are required") String instructions,
      @NotNull(message = "Estimated arrival is required") Instant estimatedArrival
  ) {}

  public record PickupCodeRequest(@NotBlank(message = "Pickup code is required") String code) {}
}
