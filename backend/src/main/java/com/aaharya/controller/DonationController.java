package com.aaharya.controller;

import com.aaharya.dto.response.ApiDtos.DonationView;
import com.aaharya.dto.response.ApiDtos.HistoryView;
import com.aaharya.entity.Donation;
import com.aaharya.entity.User;
import com.aaharya.entity.UserRole;
import com.aaharya.exception.ApiException;
import com.aaharya.mapper.DtoMapper;
import com.aaharya.repository.DonationRepository;
import com.aaharya.repository.DonationStatusHistoryRepository;
import com.aaharya.service.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;

@RestController
@RequestMapping("/api/donations")
public class DonationController {
  private final DonationRepository donations;
  private final DonationStatusHistoryRepository historyRepo;
  private final CurrentUserService currentUser;
  private final StatusHistoryService statusHistory;
  private final SmartMatchingService smartMatching;
  private final SettingsService settings;
  private final AuditService audit;

  public DonationController(
      DonationRepository donations,
      DonationStatusHistoryRepository historyRepo,
      CurrentUserService currentUser,
      StatusHistoryService statusHistory,
      SmartMatchingService smartMatching,
      SettingsService settings,
      AuditService audit
  ) {
    this.donations = donations;
    this.historyRepo = historyRepo;
    this.currentUser = currentUser;
    this.statusHistory = statusHistory;
    this.smartMatching = smartMatching;
    this.settings = settings;
    this.audit = audit;
  }

  @GetMapping
  public List<DonationView> explore(
      Authentication auth,
      @RequestParam(required = false) String status,
      @RequestParam(required = false) String category,
      @RequestParam(required = false) String city,
      @RequestParam(required = false) String q,
      @RequestParam(required = false) BigDecimal minQty,
      @RequestParam(required = false) Instant deadlineBefore,
      @RequestParam(required = false) Double latitude,
      @RequestParam(required = false) Double longitude,
      @RequestParam(required = false) Double radiusKm,
      @RequestParam(defaultValue = "newest") String sort
  ) {
    if ((latitude == null) != (longitude == null)) {
      throw ApiException.badRequest("Latitude and longitude must be provided together");
    }
    if (latitude != null && (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180)) {
      throw ApiException.badRequest("Search coordinates are outside the valid range");
    }
    if (radiusKm != null && (radiusKm <= 0 || latitude == null)) {
      throw ApiException.badRequest("A positive distance and search location are required");
    }
    if ("distance".equalsIgnoreCase(sort) && latitude == null) {
      throw ApiException.badRequest("A search location is required to sort by distance");
    }

    User viewer = authenticatedUserOrNull(auth);
    int warnHours = settings.getInt("expiry_warning_hours", 4);
    String effectiveStatus = (status == null || status.isBlank()) ? "POSTED" : ("ALL".equalsIgnoreCase(status) ? null : status.toUpperCase());
    List<Donation> list = donations.search(
        effectiveStatus,
        blankToNull(category),
        blankToNull(city),
        blankToNull(q),
        minQty,
        deadlineBefore
    );
    var results = list.stream()
        .filter(d -> !"POSTED".equals(effectiveStatus) || (!smartMatching.isExpired(d) && d.getAvailableQuantity().compareTo(BigDecimal.ZERO) > 0))
        .filter(d -> radiusKm == null || distanceKm(latitude, longitude, d) <= radiusKm);
    if ("distance".equalsIgnoreCase(sort)) {
      results = results.sorted(Comparator.comparingDouble(d -> distanceKm(latitude, longitude, d)));
    }
    return results
        .map(d -> DtoMapper.toDonationView(d, smartMatching.isUrgent(d, warnHours), mayViewExactLocation(viewer, d)))
        .toList();
  }

  @GetMapping("/{id:\\d+}")
  public DonationView detail(@PathVariable Long id, Authentication auth) {
    int warnHours = settings.getInt("expiry_warning_hours", 4);
    Donation d = donations.findById(id).orElseThrow(() -> ApiException.notFound("Donation not found"));
    User viewer = authenticatedUserOrNull(auth);
    return DtoMapper.toDonationView(d, smartMatching.isUrgent(d, warnHours), mayViewExactLocation(viewer, d));
  }

  @GetMapping("/{id:\\d+}/history")
  public List<HistoryView> history(@PathVariable Long id) {
    if (!donations.existsById(id)) throw ApiException.notFound("Donation not found");
    return historyRepo.findByDonationIdOrderByCreatedAtAsc(id).stream().map(DtoMapper::toHistoryView).toList();
  }

  @GetMapping("/{id:\\d+}/matches")
  public List<SmartMatchingService.MatchResult> matches(@PathVariable Long id, Authentication auth) {
    User user = currentUser.require(auth);
    Donation d = donations.findById(id).orElseThrow(() -> ApiException.notFound("Donation not found"));
    if (user.getRole() != UserRole.ADMIN && !d.getDonor().getId().equals(user.getId())) {
      throw ApiException.forbidden("Only the donor or admin can view recipient matches");
    }
    return smartMatching.recommendRecipients(d);
  }

  @GetMapping("/my")
  public List<DonationView> mine(Authentication auth) {
    User user = currentUser.require(auth);
    if (user.getRole() != UserRole.DONOR && user.getRole() != UserRole.ADMIN) {
      throw ApiException.forbidden("Only donors can access their donations");
    }
    int warnHours = settings.getInt("expiry_warning_hours", 4);
    return donations.findByDonorOrderByCreatedAtDesc(user).stream()
        .map(d -> DtoMapper.toDonationView(d, smartMatching.isUrgent(d, warnHours)))
        .toList();
  }

  @PostMapping
  @Transactional
  public ResponseEntity<DonationView> create(Authentication auth, @Valid @RequestBody CreateDonationRequest req) {
    User donor = currentUser.require(auth);
    if (donor.getRole() != UserRole.DONOR) {
      throw ApiException.forbidden("Only donors can publish food donations");
    }
    if (settings.getBoolean("require_verification_for_donations", false) && !donor.isVerified()) {
      throw ApiException.forbidden("Your donor account must be verified by an admin before publishing donations");
    }
    if (!req.safetyDeclared()) {
      throw ApiException.badRequest("Please confirm the food safety declaration before publishing");
    }
    Instant now = Instant.now();
    if (req.quantity().compareTo(BigDecimal.ZERO) <= 0) {
      throw ApiException.badRequest("Quantity must be greater than zero");
    }
    if ((req.pickupLatitude() == null) != (req.pickupLongitude() == null)) {
      throw ApiException.badRequest("Pickup latitude and longitude must be provided together");
    }
    if (req.collectionDeadline() != null && req.collectionDeadline().isBefore(now)) {
      throw ApiException.badRequest("Collection deadline must be in the future");
    }
    if (req.preparedAt() != null && req.expiresAt() != null
        && !req.preparedAt().isBefore(req.expiresAt())) {
      throw ApiException.badRequest("Safe consumption deadline must be after preparation time");
    }
    if (req.expiresAt() != null && req.expiresAt().isBefore(now)) {
      throw ApiException.badRequest("Safe consumption deadline must be in the future");
    }
    if (req.pickupWindowStart() != null && req.pickupWindowEnd() != null
        && !req.pickupWindowStart().isBefore(req.pickupWindowEnd())) {
      throw ApiException.badRequest("Pickup window end must be after pickup window start");
    }

    Donation d = new Donation();
    d.setDonor(donor);
    d.setTitle(req.title().trim());
    d.setCategory(blankToNull(req.category()) != null ? req.category().trim() : "Cooked Meals");
    d.setDescription(blankToNull(req.description()));
    d.setQuantity(req.quantity());
    d.setAvailableQuantity(req.quantity());
    d.setUnit(req.unit().trim());
    d.setEstimatedServings(req.estimatedServings());
    d.setDietaryInformation(blankToNull(req.dietaryInformation()));
    d.setAdditionalInstructions(blankToNull(req.additionalInstructions()));
    d.setPickupAddress(req.pickupAddress().trim());
    d.setPickupLatitude(req.pickupLatitude());
    d.setPickupLongitude(req.pickupLongitude());
    d.setCity(blankToNull(req.city()) != null ? req.city().trim() : donor.getCity());
    d.setPreparedAt(req.preparedAt());
    d.setExpiresAt(req.expiresAt());
    d.setStorageConditions(blankToNull(req.storageConditions()));
    d.setAllergens(blankToNull(req.allergens()));
    d.setPickupWindowStart(req.pickupWindowStart());
    d.setPickupWindowEnd(req.pickupWindowEnd());
    d.setCollectionDeadline(req.collectionDeadline());
    d.setImageUrl(blankToNull(req.imageUrl()));
    d.setSafetyDeclared(true);
    d.setStatus("POSTED");

    Donation saved = donations.save(d);
    statusHistory.record(saved, null, null, "POSTED", donor, "Donation published by donor");
    audit.log(donor, "DONATION_CREATED", "DONATION", saved.getId(), saved.getTitle() + " (" + saved.getQuantity() + " " + saved.getUnit() + ")");

    int warnHours = settings.getInt("expiry_warning_hours", 4);
    return ResponseEntity.status(HttpStatus.CREATED).body(DtoMapper.toDonationView(saved, smartMatching.isUrgent(saved, warnHours)));
  }

  @PatchMapping("/{id:\\d+}/cancel")
  @Transactional
  public DonationView cancel(@PathVariable Long id, Authentication auth) {
    User user = currentUser.require(auth);
    Donation d = donations.findWithLockById(id).orElseThrow(() -> ApiException.notFound("Donation not found"));
    if (user.getRole() != UserRole.ADMIN && !d.getDonor().getId().equals(user.getId())) {
      throw ApiException.forbidden("You cannot cancel this donation");
    }
    if (List.of("COMPLETED", "CANCELLED", "PICKED_UP", "DELIVERED").contains(d.getStatus())) {
      throw ApiException.badRequest("Donation cannot be cancelled in status " + d.getStatus());
    }
    String prev = d.getStatus();
    d.setStatus("CANCELLED");
    d.setAvailableQuantity(BigDecimal.ZERO);
    donations.save(d);
    statusHistory.record(d, null, prev, "CANCELLED", user, "Donation cancelled");
    audit.log(user, "DONATION_CANCELLED", "DONATION", d.getId(), "Cancelled from " + prev);
    return DtoMapper.toDonationView(d, false);
  }

  private String blankToNull(String s) {
    return s == null || s.isBlank() ? null : s.trim();
  }

  private double distanceKm(double latitude, double longitude, Donation donation) {
    if (donation.getPickupLatitude() == null || donation.getPickupLongitude() == null) {
      return Double.POSITIVE_INFINITY;
    }
    double lat1 = Math.toRadians(latitude);
    double lat2 = Math.toRadians(donation.getPickupLatitude().doubleValue());
    double deltaLat = lat2 - lat1;
    double deltaLng = Math.toRadians(donation.getPickupLongitude().doubleValue() - longitude);
    double a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2)
        + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  private User authenticatedUserOrNull(Authentication auth) {
    if (auth == null || !auth.isAuthenticated()
        || auth.getAuthorities().stream().anyMatch(authority -> "ROLE_ANONYMOUS".equals(authority.getAuthority()))) {
      return null;
    }
    return currentUser.require(auth);
  }

  private boolean mayViewExactLocation(User viewer, Donation donation) {
    if (viewer == null) return false;
    if (viewer.getRole() == UserRole.ADMIN) return true;
    if (viewer.getRole() == UserRole.RECIPIENT) return viewer.isVerified();
    return viewer.getRole() == UserRole.DONOR && donation.getDonor().getId().equals(viewer.getId());
  }

  public record CreateDonationRequest(
      @NotBlank(message = "Food title is required") String title,
      String category,
      String description,
      @NotNull(message = "Quantity is required") @Positive(message = "Quantity must be positive") BigDecimal quantity,
      @PositiveOrZero(message = "Estimated servings cannot be negative") Integer estimatedServings,
      @NotBlank(message = "Unit is required") String unit,
      @NotBlank(message = "Pickup address is required") String pickupAddress,
      @DecimalMin(value = "-90.0", message = "Latitude must be between -90 and 90")
      @DecimalMax(value = "90.0", message = "Latitude must be between -90 and 90") BigDecimal pickupLatitude,
      @DecimalMin(value = "-180.0", message = "Longitude must be between -180 and 180")
      @DecimalMax(value = "180.0", message = "Longitude must be between -180 and 180") BigDecimal pickupLongitude,
      String city,
      Instant preparedAt,
      Instant expiresAt,
      String storageConditions,
      String allergens,
      String dietaryInformation,
      String additionalInstructions,
      Instant pickupWindowStart,
      Instant pickupWindowEnd,
      Instant collectionDeadline,
      String imageUrl,
      boolean safetyDeclared
  ) {}
}
