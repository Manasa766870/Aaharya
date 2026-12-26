package com.aaharya.controller;

import com.aaharya.dto.response.ApiDtos.AuthResponse;
import com.aaharya.entity.*;
import com.aaharya.exception.ApiException;
import com.aaharya.repository.*;
import com.aaharya.security.JwtService;
import com.aaharya.service.AuditService;
import com.aaharya.service.CurrentUserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AuthController {
  private final UserRepository users;
  private final DonorProfileRepository donorProfiles;
  private final RecipientProfileRepository recipientProfiles;
  private final VolunteerProfileRepository volunteerProfiles;
  private final PasswordEncoder encoder;
  private final JwtService jwt;
  private final CurrentUserService currentUser;
  private final AuditService audit;

  public AuthController(
      UserRepository users,
      DonorProfileRepository donorProfiles,
      RecipientProfileRepository recipientProfiles,
      VolunteerProfileRepository volunteerProfiles,
      PasswordEncoder encoder,
      JwtService jwt,
      CurrentUserService currentUser,
      AuditService audit
  ) {
    this.users = users;
    this.donorProfiles = donorProfiles;
    this.recipientProfiles = recipientProfiles;
    this.volunteerProfiles = volunteerProfiles;
    this.encoder = encoder;
    this.jwt = jwt;
    this.currentUser = currentUser;
    this.audit = audit;
  }

  @GetMapping("/health")
  public Map<String, String> health() {
    return Map.of("status", "UP", "service", "AAHARYA");
  }

  @PostMapping("/auth/register")
  @Transactional
  public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {
    String email = req.email().trim().toLowerCase();
    if (users.existsByEmail(email)) {
      throw ApiException.conflict("An account with this email already exists");
    }
    UserRole role;
    try {
      role = UserRole.valueOf(req.role().trim().toUpperCase());
    } catch (IllegalArgumentException e) {
      throw ApiException.badRequest("Invalid registration role");
    }
    if (role == UserRole.ADMIN) {
      throw ApiException.badRequest("Admin accounts cannot be self-registered");
    }

    User user = new User();
    user.setName(req.name().trim());
    user.setEmail(email);
    user.setPasswordHash(encoder.encode(req.password()));
    user.setRole(role);
    user.setOrganizationName(blankToNull(req.organizationName()));
    user.setPhone(blankToNull(req.phone()));
    user.setCity(blankToNull(req.city()));
    user.setAddress(blankToNull(req.address()));
    user.setVerified(role == UserRole.VOLUNTEER);
    user.setActive(true);
    users.save(user);

    if (role == UserRole.DONOR) {
      DonorProfile p = new DonorProfile();
      p.setUser(user);
      p.setBusinessName(user.getOrganizationName() != null ? user.getOrganizationName() : user.getName());
      p.setBusinessType(req.organizationType() != null && !req.organizationType().isBlank() ? req.organizationType().trim() : "Restaurant");
      p.setFssaiNumber(blankToNull(req.registrationNumber()));
      p.setContactPerson(user.getName());
      p.setPhone(user.getPhone());
      p.setAddress(user.getAddress());
      p.setCity(user.getCity());
      donorProfiles.save(p);
    } else if (role == UserRole.RECIPIENT) {
      RecipientProfile p = new RecipientProfile();
      p.setUser(user);
      p.setOrganizationName(user.getOrganizationName() != null ? user.getOrganizationName() : user.getName());
      p.setOrganizationType(req.organizationType() != null && !req.organizationType().isBlank() ? req.organizationType().trim() : "NGO");
      p.setRegistrationNumber(blankToNull(req.registrationNumber()));
      p.setCapacityMeals(req.capacityMeals());
      p.setDietaryPreferences(blankToNull(req.dietaryPreferences()));
      p.setPhone(user.getPhone());
      p.setAddress(user.getAddress());
      p.setCity(user.getCity());
      recipientProfiles.save(p);
    } else if (role == UserRole.VOLUNTEER) {
      VolunteerProfile p = new VolunteerProfile();
      p.setUser(user);
      p.setPhone(user.getPhone());
      p.setServiceArea(blankToNull(req.serviceArea()));
      p.setCity(user.getCity());
      p.setVehicleType(blankToNull(req.vehicleType()));
      p.setAvailabilityStatus("AVAILABLE");
      volunteerProfiles.save(p);
    }

    audit.log(user, "USER_REGISTERED", "USER", user.getId(), "Registered as " + role.name());
    return ResponseEntity.status(HttpStatus.CREATED).body(toAuthResponse(user));
  }

  @PostMapping("/auth/login")
  public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req) {
    User user = users.findByEmail(req.email().trim().toLowerCase())
        .orElseThrow(() -> ApiException.unauthorized("Invalid email or password"));
    if (!encoder.matches(req.password(), user.getPasswordHash())) {
      throw ApiException.unauthorized("Invalid email or password");
    }
    if (!user.isActive()) {
      throw ApiException.forbidden("Your account has been deactivated. Contact support.");
    }
    return ResponseEntity.ok(toAuthResponse(user));
  }

  @GetMapping("/auth/me")
  public AuthResponse me(Authentication auth) {
    User user = currentUser.require(auth);
    return toAuthResponse(user);
  }

  private AuthResponse toAuthResponse(User user) {
    return new AuthResponse(
        jwt.generateToken(user.getEmail(), user.getRole().name()),
        user.getId(), user.getName(), user.getEmail(), user.getRole().name(),
        user.getOrganizationName(), user.getCity(), user.isVerified(), user.getProfilePhotoUrl()
    );
  }

  private String blankToNull(String value) {
    return value == null || value.isBlank() ? null : value.trim();
  }

  public record RegisterRequest(
      @NotBlank(message = "Full name is required") String name,
      @Email(message = "Valid email is required") @NotBlank String email,
      @Size(min = 8, message = "Password must be at least 8 characters") @NotBlank String password,
      @NotBlank String role,
      String organizationName,
      String organizationType,
      String registrationNumber,
      String phone,
      String city,
      String address,
      Integer capacityMeals,
      String dietaryPreferences,
      String serviceArea,
      String vehicleType
  ) {}

  public record LoginRequest(
      @Email(message = "Valid email is required") @NotBlank String email,
      @NotBlank(message = "Password is required") String password
  ) {}
}
