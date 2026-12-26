package com.aaharya.controller;

import com.aaharya.dto.response.ApiDtos.CategoryCount;
import com.aaharya.dto.response.ApiDtos.PublicImpactResponse;
import com.aaharya.dto.response.ApiDtos.ReportView;
import com.aaharya.entity.*;
import com.aaharya.exception.ApiException;
import com.aaharya.mapper.DtoMapper;
import com.aaharya.repository.*;
import com.aaharya.service.CurrentUserService;
import com.aaharya.service.SettingsService;
import com.aaharya.service.SmartMatchingService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api")
public class AnalyticsController {
  private final DonationRepository donations;
  private final DonationRequestRepository requests;
  private final VolunteerAssignmentRepository assignments;
  private final UserRepository users;
  private final AnnouncementRepository announcements;
  private final ReportRepository reports;
  private final SettingsService settings;
  private final SmartMatchingService smartMatching;
  private final CurrentUserService currentUser;
  private final VolunteerAssignmentAttemptRepository assignmentAttempts;
  private final VolunteerProfileRepository volunteerProfiles;
  private final FeedbackRepository feedbacks;

  public AnalyticsController(
      DonationRepository donations,
      DonationRequestRepository requests,
      VolunteerAssignmentRepository assignments,
      UserRepository users,
      AnnouncementRepository announcements,
      ReportRepository reports,
      SettingsService settings,
      SmartMatchingService smartMatching,
      CurrentUserService currentUser,
      VolunteerAssignmentAttemptRepository assignmentAttempts,
      VolunteerProfileRepository volunteerProfiles,
      FeedbackRepository feedbacks
  ) {
    this.donations = donations;
    this.requests = requests;
    this.assignments = assignments;
    this.users = users;
    this.announcements = announcements;
    this.reports = reports;
    this.settings = settings;
    this.smartMatching = smartMatching;
    this.currentUser = currentUser;
    this.assignmentAttempts = assignmentAttempts;
    this.volunteerProfiles = volunteerProfiles;
    this.feedbacks = feedbacks;
  }

  @GetMapping("/public/impact")
  public PublicImpactResponse publicImpact() {
    BigDecimal rescued = donations.sumRescuedQuantity();
    if (rescued == null) rescued = BigDecimal.ZERO;
    BigDecimal mealsPerKg = settings.getDecimal("estimated_meals_per_kg", BigDecimal.valueOf(3));
    BigDecimal estMeals = rescued.multiply(mealsPerKg);

    Map<String, Long> byCat = donations.findAll().stream()
        .collect(Collectors.groupingBy(d -> d.getCategory() != null && !d.getCategory().isBlank() ? d.getCategory() : "Other", Collectors.counting()));
    List<CategoryCount> categories = byCat.entrySet().stream()
        .map(e -> new CategoryCount(e.getKey(), e.getValue()))
        .sorted(Comparator.comparingLong(CategoryCount::count).reversed())
        .toList();

    return new PublicImpactResponse(
        rescued,
        estMeals,
        donations.countByStatus("COMPLETED"),
        donations.countByStatus("POSTED"),
        users.countByRoleAndActiveTrue(UserRole.RECIPIENT),
        users.countByRoleAndActiveTrue(UserRole.DONOR),
        users.countByRoleAndActiveTrue(UserRole.VOLUNTEER),
        categories
    );
  }

  @GetMapping("/analytics/donor")
  public Map<String, Object> donorStats(Authentication auth) {
    User donor = currentUser.require(auth);
    if (donor.getRole() != UserRole.DONOR && donor.getRole() != UserRole.ADMIN) {
      throw ApiException.forbidden("Donor access required");
    }
    int warnHours = settings.getInt("expiry_warning_hours", 4);
    List<Donation> mine = donations.findByDonorOrderByCreatedAtDesc(donor);
    BigDecimal rescued = donations.sumRescuedQuantityByDonor(donor);
    if (rescued == null) rescued = BigDecimal.ZERO;
    BigDecimal mealsPerKg = settings.getDecimal("estimated_meals_per_kg", BigDecimal.valueOf(3));
    long urgentCount = mine.stream().filter(d -> "POSTED".equals(d.getStatus()) && smartMatching.isUrgent(d, warnHours)).count();

    Map<String, Long> byStatus = mine.stream()
        .collect(Collectors.groupingBy(Donation::getStatus, Collectors.counting()));

    Map<String, Object> res = new LinkedHashMap<>();
    res.put("totalDonations", mine.size());
    res.put("availableDonations", donations.countByDonorAndStatus(donor, "POSTED"));
    res.put("completedDonations", donations.countByDonorAndStatus(donor, "COMPLETED"));
    res.put("pendingRequests", requests.countByDonationDonorAndStatus(donor, "REQUESTED"));
    res.put("rescuedQuantity", rescued);
    res.put("estimatedMeals", rescued.multiply(mealsPerKg));
    res.put("urgentDonations", urgentCount);
    res.put("statusBreakdown", byStatus);
    return res;
  }

  @GetMapping("/analytics/recipient")
  public Map<String, Object> recipientStats(Authentication auth) {
    User rec = currentUser.require(auth);
    if (rec.getRole() != UserRole.RECIPIENT && rec.getRole() != UserRole.ADMIN) {
      throw ApiException.forbidden("Recipient access required");
    }
    BigDecimal received = requests.sumCompletedQuantityByRecipient(rec);
    if (received == null) received = BigDecimal.ZERO;
    BigDecimal mealsPerKg = settings.getDecimal("estimated_meals_per_kg", BigDecimal.valueOf(3));

    Map<String, Object> res = new LinkedHashMap<>();
    res.put("availableDonations", donations.countByStatus("POSTED"));
    res.put("activeRequests", requests.countByRecipientAndStatus(rec, "REQUESTED"));
    res.put("approvedRequests", requests.countByRecipientAndStatus(rec, "ACCEPTED") + requests.countByRecipientAndStatus(rec, "VOLUNTEER_ASSIGNED"));
    res.put("incomingDeliveries", requests.countByRecipientAndStatus(rec, "PICKED_UP") + requests.countByRecipientAndStatus(rec, "DELIVERED"));
    res.put("completedCollections", requests.countByRecipientAndStatus(rec, "COMPLETED"));
    res.put("receivedQuantity", received);
    res.put("estimatedMeals", received.multiply(mealsPerKg));
    return res;
  }

  @GetMapping("/analytics/volunteer")
  @Transactional(readOnly=true)
  public Map<String, Object> volunteerStats(Authentication auth) {
    User vol = currentUser.require(auth);
    if (vol.getRole() != UserRole.VOLUNTEER && vol.getRole() != UserRole.ADMIN) {
      throw ApiException.forbidden("Volunteer access required");
    }
    Map<String, Object> res = new LinkedHashMap<>();
    List<VolunteerAssignment> myAssignments = assignments.findByVolunteerOrderByCreatedAtDesc(vol);
    BigDecimal deliveredQuantity = myAssignments.stream()
        .filter(a -> "COMPLETED".equals(a.getStatus()) && a.getRequest() != null && a.getRequest().getQuantity() != null)
        .map(a -> a.getRequest().getQuantity())
        .reduce(BigDecimal.ZERO, BigDecimal::add);
    BigDecimal mealsPerKg = settings.getDecimal("estimated_meals_per_kg", BigDecimal.valueOf(3));

    long availableTasks;
    if (vol.getRole() == UserRole.ADMIN) {
      availableTasks = assignments.countByStatus("AVAILABLE");
    } else {
      VolunteerProfile profile = volunteerProfiles.findByUser(vol).orElse(null);
      if (!vol.isActive() || profile == null
          || !"AVAILABLE".equalsIgnoreCase(profile.getAvailabilityStatus())) {
        availableTasks = 0;
      } else {
        availableTasks = assignments.findByStatusOrderByCreatedAtDesc("AVAILABLE").stream()
            .filter(a -> assignmentAttempts.findByAssignmentAndVolunteer(a, vol)
                .map(attempt -> !"DECLINED".equals(attempt.getOutcome())
                    && !"EXPIRED".equals(attempt.getOutcome()))
                .orElse(true))
            .filter(a -> a.getRequest() != null && "ACCEPTED".equals(a.getRequest().getStatus()))
            .filter(a -> a.getDonation().getCollectionDeadline() == null
                || a.getDonation().getCollectionDeadline().isAfter(Instant.now()))
            .filter(a -> profile.getMaxCarryingCapacityKg() == null
                || a.getDonation().getQuantity().compareTo(profile.getMaxCarryingCapacityKg()) <= 0)
            .count();
      }
    }
    res.put("availableTasks", availableTasks);
    res.put("activeAssignments", assignments.countByVolunteerAndStatus(vol, "ASSIGNED") + assignments.countByVolunteerAndStatus(vol, "PICKED_UP"));
    res.put("deliveredAwaitingConfirm", assignments.countByVolunteerAndStatus(vol, "DELIVERED"));
    res.put("completedDeliveries", assignments.countByVolunteerAndStatus(vol, "COMPLETED"));
    res.put("totalClaimed", assignments.countByVolunteer(vol));
    res.put("cancelledDeliveries", assignments.countByVolunteerAndStatus(vol, "CANCELLED"));
    res.put("missedAssignments", assignmentAttempts.countByVolunteerAndOutcome(vol, "EXPIRED"));
    res.put("declinedAssignments", assignmentAttempts.countByVolunteerAndOutcome(vol, "DECLINED"));
    res.put("totalQuantityDelivered", deliveredQuantity);
    res.put("estimatedMealsDelivered", deliveredQuantity.multiply(mealsPerKg));
    var feedbackList = feedbacks.findByToUserOrderByCreatedAtDesc(vol);
    double averageRating = feedbackList.isEmpty() ? 0.0
        : feedbackList.stream().mapToInt(com.aaharya.entity.Feedback::getRating).average().orElse(0.0);
    res.put("averageRating", Math.round(averageRating * 10.0) / 10.0);
    res.put("ratingCount", feedbackList.size());
    return res;
  }

  @GetMapping("/announcements")
  public List<Map<String, Object>> activeAnnouncements() {
    return announcements.findByActiveTrueOrderByCreatedAtDesc().stream()
        .map(a -> {
          Map<String, Object> m = new LinkedHashMap<>();
          m.put("id", a.getId());
          m.put("title", a.getTitle());
          m.put("message", a.getMessage());
          m.put("audience", a.getAudience());
          m.put("createdAt", a.getCreatedAt());
          return m;
        }).toList();
  }

  @PostMapping("/reports")
  public ResponseEntity<ReportView> submitReport(Authentication auth, @Valid @RequestBody CreateReportRequest req) {
    User reporter = currentUser.require(auth);
    Report r = new Report();
    r.setReporter(reporter);
    r.setSubject(req.subject().trim());
    r.setDescription(req.description().trim());
    if (req.donationId() != null) {
      donations.findById(req.donationId()).ifPresent(r::setDonation);
    }
    if (req.reportedUserId() != null) {
      users.findById(req.reportedUserId()).ifPresent(r::setReportedUser);
    }
    r.setStatus("OPEN");
    return ResponseEntity.status(HttpStatus.CREATED).body(DtoMapper.toReportView(reports.save(r)));
  }

  public record CreateReportRequest(
      Long donationId,
      Long reportedUserId,
      @NotBlank(message = "Subject is required") String subject,
      @NotBlank(message = "Description is required") String description
  ) {}
}
