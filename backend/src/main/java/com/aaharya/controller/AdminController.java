package com.aaharya.controller;

import com.aaharya.dto.response.ApiDtos.*;
import com.aaharya.entity.*;
import com.aaharya.exception.ApiException;
import com.aaharya.mapper.DtoMapper;
import com.aaharya.repository.*;
import com.aaharya.service.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {
  private final UserRepository users;
  private final DonationRepository donations;
  private final DonationRequestRepository requests;
  private final VolunteerAssignmentRepository assignments;
  private final ReportRepository reports;
  private final AnnouncementRepository announcements;
  private final AuditLogRepository auditLogs;
  private final PlatformSettingRepository settingsRepo;
  private final NotificationService notifications;
  private final AuditService audit;
  private final CurrentUserService currentUser;
  private final SmartMatchingService smartMatching;
  private final SettingsService settings;

  public AdminController(
      UserRepository users,
      DonationRepository donations,
      DonationRequestRepository requests,
      VolunteerAssignmentRepository assignments,
      ReportRepository reports,
      AnnouncementRepository announcements,
      AuditLogRepository auditLogs,
      PlatformSettingRepository settingsRepo,
      NotificationService notifications,
      AuditService audit,
      CurrentUserService currentUser,
      SmartMatchingService smartMatching,
      SettingsService settings
  ) {
    this.users = users;
    this.donations = donations;
    this.requests = requests;
    this.assignments = assignments;
    this.reports = reports;
    this.announcements = announcements;
    this.auditLogs = auditLogs;
    this.settingsRepo = settingsRepo;
    this.notifications = notifications;
    this.audit = audit;
    this.currentUser = currentUser;
    this.smartMatching = smartMatching;
    this.settings = settings;
  }

  @GetMapping("/overview")
  public Map<String, Object> overview() {
    BigDecimal rescued = donations.sumRescuedQuantity();
    if (rescued == null) rescued = BigDecimal.ZERO;
    BigDecimal mealsPerKg = settings.getDecimal("estimated_meals_per_kg", BigDecimal.valueOf(3));

    Map<String, Object> res = new LinkedHashMap<>();
    res.put("totalUsers", users.count());
    res.put("donors", users.countByRole(UserRole.DONOR));
    res.put("recipients", users.countByRole(UserRole.RECIPIENT));
    res.put("volunteers", users.countByRole(UserRole.VOLUNTEER));
    res.put("pendingVerifications", users.countByVerifiedFalseAndRoleIn(List.of(UserRole.DONOR, UserRole.RECIPIENT)));
    res.put("totalDonations", donations.count());
    res.put("activeDonations", donations.countByStatus("POSTED"));
    res.put("completedDonations", donations.countByStatus("COMPLETED"));
    res.put("totalRequests", requests.count());
    res.put("pendingRequests", requests.countByStatus("REQUESTED"));
    res.put("availableAssignments", assignments.countByStatus("AVAILABLE"));
    res.put("activeDeliveries", assignments.countByStatus("ASSIGNED") + assignments.countByStatus("PICKED_UP"));
    res.put("openReports", reports.countByStatus("OPEN"));
    res.put("totalRescuedKg", rescued);
    res.put("estimatedMeals", rescued.multiply(mealsPerKg));
    return res;
  }

  @GetMapping("/users")
  public List<UserSummary> allUsers(@RequestParam(required = false) String role) {
    if (role != null && !role.isBlank()) {
      try {
        return users.findByRoleOrderByCreatedAtDesc(UserRole.valueOf(role.trim().toUpperCase())).stream()
            .map(DtoMapper::toUserSummary).toList();
      } catch (IllegalArgumentException e) {
        throw ApiException.badRequest("Invalid role filter");
      }
    }
    return users.findAll().stream()
        .sorted(Comparator.comparing(User::getCreatedAt).reversed())
        .map(DtoMapper::toUserSummary).toList();
  }

  @PatchMapping("/users/{id:\\d+}/verify")
  @Transactional
  public UserSummary verifyUser(@PathVariable Long id, Authentication auth, @RequestBody(required = false) VerifyRequest body) {
    User admin = currentUser.require(auth);
    User target = users.findById(id).orElseThrow(() -> ApiException.notFound("User not found"));
    boolean verified = body == null || body.verified() == null || body.verified();
    target.setVerified(verified);
    users.save(target);

    notifications.notify(target,
        verified ? "Account verified!" : "Verification update",
        verified ? "Your AAHARYA partner account has been verified by an administrator." : "Your verification status was updated to unverified.",
        verified ? "SUCCESS" : "WARNING",
        "/dashboard/" + target.getRole().name().toLowerCase());
    audit.log(admin, verified ? "USER_VERIFIED" : "USER_UNVERIFIED", "USER", target.getId(), target.getEmail());
    return DtoMapper.toUserSummary(target);
  }

  @PatchMapping("/users/{id:\\d+}/status")
  @Transactional
  public UserSummary toggleActive(@PathVariable Long id, Authentication auth, @RequestBody StatusRequest body) {
    User admin = currentUser.require(auth);
    User target = users.findById(id).orElseThrow(() -> ApiException.notFound("User not found"));
    if (target.getId().equals(admin.getId())) {
      throw ApiException.badRequest("You cannot deactivate your own admin account");
    }
    target.setActive(body.active());
    users.save(target);
    audit.log(admin, body.active() ? "USER_ACTIVATED" : "USER_DEACTIVATED", "USER", target.getId(), target.getEmail());
    return DtoMapper.toUserSummary(target);
  }

  @GetMapping("/donations")
  public List<DonationView> allDonations() {
    int warnHours = settings.getInt("expiry_warning_hours", 4);
    return donations.findAllByOrderByCreatedAtDesc().stream()
        .map(d -> DtoMapper.toDonationView(d, smartMatching.isUrgent(d, warnHours))).toList();
  }

  @GetMapping("/requests")
  @Transactional(readOnly = true)
  public List<RequestView> allRequests() {
    return requests.findAllByOrderByCreatedAtDesc().stream()
        .map(r -> DtoMapper.toRequestView(r, assignments.findByRequest(r).orElse(null), false, false)).toList();
  }

  @GetMapping("/assignments")
  @Transactional(readOnly = true)
  public List<AssignmentView> allAssignments() {
    return assignments.findAllByOrderByCreatedAtDesc().stream()
        .map(a -> DtoMapper.toAssignmentView(a, false, false, true)).toList();
  }

  @GetMapping("/reports")
  public List<ReportView> allReports() {
    return reports.findAllByOrderByCreatedAtDesc().stream().map(DtoMapper::toReportView).toList();
  }

  @PatchMapping("/reports/{id:\\d+}/resolve")
  @Transactional
  public ReportView resolveReport(@PathVariable Long id, Authentication auth, @RequestBody ResolveReportRequest body) {
    User admin = currentUser.require(auth);
    Report r = reports.findById(id).orElseThrow(() -> ApiException.notFound("Report not found"));
    r.setStatus(body.status() != null && !body.status().isBlank() ? body.status().toUpperCase() : "RESOLVED");
    r.setResolutionNote(body.resolutionNote());
    reports.save(r);
    audit.log(admin, "REPORT_UPDATED", "REPORT", r.getId(), "Status -> " + r.getStatus());
    return DtoMapper.toReportView(r);
  }

  @GetMapping("/announcements")
  public List<Announcement> listAnnouncements() {
    return announcements.findAllByOrderByCreatedAtDesc();
  }

  @PostMapping("/announcements")
  public Map<String, Object> createAnnouncement(Authentication auth, @Valid @RequestBody CreateAnnouncementRequest req) {
    User admin = currentUser.require(auth);
    Announcement a = new Announcement();
    a.setTitle(req.title().trim());
    a.setMessage(req.message().trim());
    a.setAudience(req.audience() != null && !req.audience().isBlank() ? req.audience().toUpperCase() : "ALL");
    a.setCreatedBy(admin);
    a.setActive(true);
    Announcement saved = announcements.save(a);
    audit.log(admin, "ANNOUNCEMENT_CREATED", "ANNOUNCEMENT", saved.getId(), saved.getTitle());
    return Map.of("id", saved.getId(), "title", saved.getTitle(), "message", saved.getMessage(), "audience", saved.getAudience(), "active", saved.isActive(), "createdAt", saved.getCreatedAt());
  }

  @GetMapping("/settings")
  public List<PlatformSetting> getSettings() {
    return settingsRepo.findAll();
  }

  @PutMapping("/settings")
  @Transactional
  public PlatformSetting updateSetting(Authentication auth, @RequestBody UpdateSettingRequest req) {
    User admin = currentUser.require(auth);
    PlatformSetting s = settingsRepo.findById(req.key()).orElseGet(() -> {
      PlatformSetting ns = new PlatformSetting();
      ns.setKey(req.key());
      return ns;
    });
    s.setValue(req.value());
    if (req.description() != null) s.setDescription(req.description());
    settingsRepo.save(s);
    audit.log(admin, "SETTING_UPDATED", "SETTING", null, req.key() + " = " + req.value());
    return s;
  }

  @GetMapping("/audit-logs")
  public List<Map<String, Object>> auditLogs() {
    return auditLogs.findTop100ByOrderByCreatedAtDesc().stream().map(l -> {
      Map<String, Object> m = new LinkedHashMap<>();
      m.put("id", l.getId());
      m.put("actorEmail", l.getActorEmail());
      m.put("action", l.getAction());
      m.put("entityType", l.getEntityType());
      m.put("entityId", l.getEntityId());
      m.put("details", l.getDetails());
      m.put("createdAt", l.getCreatedAt());
      return m;
    }).toList();
  }

  public record VerifyRequest(Boolean verified) {}
  public record StatusRequest(boolean active) {}
  public record ResolveReportRequest(String status, String resolutionNote) {}
  public record CreateAnnouncementRequest(@NotBlank String title, @NotBlank String message, String audience) {}
  public record UpdateSettingRequest(@NotBlank String key, @NotBlank String value, String description) {}
}
