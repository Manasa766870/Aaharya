package com.aaharya.controller;

import com.aaharya.dto.response.ApiDtos.NotificationView;
import com.aaharya.dto.response.ApiDtos.UserSummary;
import com.aaharya.entity.*;
import com.aaharya.exception.ApiException;
import com.aaharya.mapper.DtoMapper;
import com.aaharya.repository.*;
import com.aaharya.service.CurrentUserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class UserController {
  private final UserRepository users;
  private final DonorProfileRepository donorProfiles;
  private final RecipientProfileRepository recipientProfiles;
  private final VolunteerProfileRepository volunteerProfiles;
  private final NotificationRepository notifications;
  private final CurrentUserService currentUser;

  public UserController(
      UserRepository users,
      DonorProfileRepository donorProfiles,
      RecipientProfileRepository recipientProfiles,
      VolunteerProfileRepository volunteerProfiles,
      NotificationRepository notifications,
      CurrentUserService currentUser
  ) {
    this.users = users;
    this.donorProfiles = donorProfiles;
    this.recipientProfiles = recipientProfiles;
    this.volunteerProfiles = volunteerProfiles;
    this.notifications = notifications;
    this.currentUser = currentUser;
  }

  @GetMapping("/users/me")
  public Map<String, Object> profile(Authentication auth) {
    User u = currentUser.require(auth);
    Map<String, Object> res = new LinkedHashMap<>();
    res.put("user", DtoMapper.toUserSummary(u));
    res.put("profilePhotoUrl", u.getProfilePhotoUrl());
    res.put("latitude", u.getLatitude());
    res.put("longitude", u.getLongitude());
    if (u.getRole() == UserRole.DONOR) {
      donorProfiles.findByUser(u).ifPresent(p -> res.put("donorProfile", Map.of(
          "businessName", nullSafe(p.getBusinessName()),
          "businessType", nullSafe(p.getBusinessType()),
          "fssaiNumber", nullSafe(p.getFssaiNumber()),
          "contactPerson", nullSafe(p.getContactPerson()),
          "phone", nullSafe(p.getPhone()),
          "address", nullSafe(p.getAddress()),
          "city", nullSafe(p.getCity())
      )));
    } else if (u.getRole() == UserRole.RECIPIENT) {
      recipientProfiles.findByUser(u).ifPresent(p -> res.put("recipientProfile", Map.of(
          "organizationName", nullSafe(p.getOrganizationName()),
          "organizationType", nullSafe(p.getOrganizationType()),
          "registrationNumber", nullSafe(p.getRegistrationNumber()),
          "capacityMeals", p.getCapacityMeals() != null ? p.getCapacityMeals() : 0,
          "dietaryPreferences", nullSafe(p.getDietaryPreferences()),
          "phone", nullSafe(p.getPhone()),
          "address", nullSafe(p.getAddress()),
          "city", nullSafe(p.getCity())
      )));
    } else if (u.getRole() == UserRole.VOLUNTEER) {
      volunteerProfiles.findByUser(u).ifPresent(p -> {
        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("phone", nullSafe(p.getPhone()));
        profile.put("serviceArea", nullSafe(p.getServiceArea()));
        profile.put("city", nullSafe(p.getCity()));
        profile.put("vehicleType", nullSafe(p.getVehicleType()));
        profile.put("availabilityStatus", nullSafe(p.getAvailabilityStatus()));
        profile.put("maxDeliveryDistanceKm", p.getMaxDeliveryDistanceKm() != null ? p.getMaxDeliveryDistanceKm() : BigDecimal.ZERO);
        profile.put("maxCarryingCapacityKg", p.getMaxCarryingCapacityKg() != null ? p.getMaxCarryingCapacityKg() : BigDecimal.ZERO);
        profile.put("emergencyContact", nullSafe(p.getEmergencyContact()));
        profile.put("availableDays", nullSafe(p.getAvailableDays()));
        profile.put("availableTimes", nullSafe(p.getAvailableTimes()));
        profile.put("profilePhotoUrl", nullSafe(p.getProfilePhotoUrl()));
        profile.put("lastAvailabilityUpdate", p.getLastAvailabilityUpdate() != null ? p.getLastAvailabilityUpdate() : Instant.EPOCH);
        res.put("volunteerProfile", profile);
      });
    }
    return res;
  }

  @PutMapping("/users/me")
  @Transactional
  public UserSummary updateProfile(Authentication auth, @Valid @RequestBody UpdateProfileRequest req) {
    User u = currentUser.require(auth);
    if ((req.latitude() == null) != (req.longitude() == null)) {
      throw ApiException.badRequest("Latitude and longitude must be provided together");
    }
    if (req.name() != null && !req.name().isBlank()) u.setName(req.name().trim());
    if (req.organizationName() != null) u.setOrganizationName(req.organizationName().trim());
    if (req.phone() != null) u.setPhone(req.phone().trim());
    if (req.city() != null) u.setCity(req.city().trim());
    if (req.address() != null) u.setAddress(req.address().trim());
    if (req.profilePhotoUrl() != null) u.setProfilePhotoUrl(req.profilePhotoUrl().trim());
    if (req.latitude() != null || req.longitude() != null) {
      u.setLatitude(req.latitude());
      u.setLongitude(req.longitude());
    }
    users.save(u);

    if (u.getRole() == UserRole.DONOR) {
      DonorProfile p = donorProfiles.findByUser(u).orElseGet(() -> {
        DonorProfile np = new DonorProfile();
        np.setUser(u);
        np.setBusinessName(u.getOrganizationName() != null ? u.getOrganizationName() : u.getName());
        np.setBusinessType("Restaurant");
        return np;
      });
      if (req.organizationName() != null && !req.organizationName().isBlank()) p.setBusinessName(req.organizationName().trim());
      if (req.organizationType() != null && !req.organizationType().isBlank()) p.setBusinessType(req.organizationType().trim());
      if (req.registrationNumber() != null) p.setFssaiNumber(req.registrationNumber().trim());
      if (req.phone() != null) p.setPhone(req.phone().trim());
      if (req.city() != null) p.setCity(req.city().trim());
      if (req.address() != null) p.setAddress(req.address().trim());
      donorProfiles.save(p);
    } else if (u.getRole() == UserRole.RECIPIENT) {
      RecipientProfile p = recipientProfiles.findByUser(u).orElseGet(() -> {
        RecipientProfile np = new RecipientProfile();
        np.setUser(u);
        np.setOrganizationName(u.getOrganizationName() != null ? u.getOrganizationName() : u.getName());
        np.setOrganizationType("NGO");
        return np;
      });
      if (req.organizationName() != null && !req.organizationName().isBlank()) p.setOrganizationName(req.organizationName().trim());
      if (req.organizationType() != null && !req.organizationType().isBlank()) p.setOrganizationType(req.organizationType().trim());
      if (req.registrationNumber() != null) p.setRegistrationNumber(req.registrationNumber().trim());
      if (req.capacityMeals() != null) p.setCapacityMeals(req.capacityMeals());
      if (req.dietaryPreferences() != null) p.setDietaryPreferences(req.dietaryPreferences().trim());
      if (req.phone() != null) p.setPhone(req.phone().trim());
      if (req.city() != null) p.setCity(req.city().trim());
      if (req.address() != null) p.setAddress(req.address().trim());
      recipientProfiles.save(p);
    } else if (u.getRole() == UserRole.VOLUNTEER) {
      VolunteerProfile p = volunteerProfiles.findByUser(u).orElseGet(() -> {
        VolunteerProfile np = new VolunteerProfile();
        np.setUser(u);
        return np;
      });
      if (req.phone() != null) p.setPhone(req.phone().trim());
      if (req.city() != null) p.setCity(req.city().trim());
      if (req.serviceArea() != null) p.setServiceArea(req.serviceArea().trim());
      if (req.vehicleType() != null) p.setVehicleType(req.vehicleType().trim());
      if (req.maxDeliveryDistanceKm() != null) p.setMaxDeliveryDistanceKm(req.maxDeliveryDistanceKm());
      if (req.maxCarryingCapacityKg() != null) p.setMaxCarryingCapacityKg(req.maxCarryingCapacityKg());
      if (req.emergencyContact() != null) p.setEmergencyContact(req.emergencyContact().trim());
      if (req.availableDays() != null) p.setAvailableDays(req.availableDays().trim());
      if (req.availableTimes() != null) p.setAvailableTimes(req.availableTimes().trim());
      if (req.availabilityStatus() != null && !req.availabilityStatus().isBlank()) {
        String status = req.availabilityStatus().trim().toUpperCase();
        if (!List.of("AVAILABLE", "BUSY", "OFFLINE").contains(status)) {
          throw ApiException.badRequest("Availability must be AVAILABLE, BUSY, or OFFLINE");
        }
        p.setAvailabilityStatus(status);
        p.setLastAvailabilityUpdate(Instant.now());
      }
      volunteerProfiles.save(p);
    }
    return DtoMapper.toUserSummary(u);
  }

  @GetMapping("/notifications")
  public Map<String, Object> myNotifications(Authentication auth) {
    User u = currentUser.require(auth);
    List<NotificationView> items = notifications.findByUserOrderByCreatedAtDesc(u).stream()
        .map(DtoMapper::toNotificationView).toList();
    long unread = notifications.countByUserAndReadFalse(u);
    return Map.of("items", items, "unreadCount", unread);
  }

  @PatchMapping("/notifications/{id:\\d+}/read")
  @Transactional
  public NotificationView markRead(@PathVariable Long id, Authentication auth) {
    User u = currentUser.require(auth);
    Notification n = notifications.findById(id).orElseThrow(() -> ApiException.notFound("Notification not found"));
    if (!n.getUser().getId().equals(u.getId())) throw ApiException.forbidden("Not authorized");
    n.setRead(true);
    return DtoMapper.toNotificationView(notifications.save(n));
  }

  @PatchMapping("/notifications/read-all")
  @Transactional
  public Map<String, Object> markAllRead(Authentication auth) {
    User u = currentUser.require(auth);
    List<Notification> list = notifications.findByUserOrderByCreatedAtDesc(u);
    list.forEach(n -> n.setRead(true));
    notifications.saveAll(list);
    return Map.of("unreadCount", 0);
  }

  private String nullSafe(String s) { return s == null ? "" : s; }

  public record UpdateProfileRequest(
      String name,
      String organizationName,
      String organizationType,
      String registrationNumber,
      Integer capacityMeals,
      String dietaryPreferences,
      String phone,
      String city,
      String address,
      String serviceArea,
      String vehicleType,
      String availabilityStatus,
      @DecimalMin(value = "0.0") BigDecimal maxDeliveryDistanceKm,
      @DecimalMin(value = "0.0") BigDecimal maxCarryingCapacityKg,
      String emergencyContact,
      String availableDays,
      String availableTimes,
      @jakarta.validation.constraints.Size(max = 500000, message = "Profile photo must be under 500 KB after compression")
      String profilePhotoUrl,
      @DecimalMin(value = "-90.0", message = "Latitude must be between -90 and 90")
      @DecimalMax(value = "90.0", message = "Latitude must be between -90 and 90") java.math.BigDecimal latitude,
      @DecimalMin(value = "-180.0", message = "Longitude must be between -180 and 180")
      @DecimalMax(value = "180.0", message = "Longitude must be between -180 and 180") java.math.BigDecimal longitude
  ) {}
}
