package com.aaharya.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class ApiDtos {
  private ApiDtos() {}

  public record AuthResponse(
      String token, Long id, String name, String email, String role,
      String organizationName, String city, boolean verified, String profilePhotoUrl
  ) {}

  public record UserSummary(
      Long id, String name, String email, String role, String organizationName,
      String phone, String city, String address, boolean verified, boolean active, Instant createdAt
  ) {}

  public record DonationView(
      Long id, Long donorId, String donorName, boolean donorVerified,
      String title, String category, String description,
      BigDecimal quantity, BigDecimal availableQuantity, String unit,
      Integer estimatedServings, String dietaryInformation, String additionalInstructions,
      Instant collectionDeadline, String pickupAddress, String city,
      BigDecimal pickupLatitude, BigDecimal pickupLongitude,
      Instant preparedAt, Instant expiresAt, String storageConditions,
      String allergens, Instant pickupWindowStart, Instant pickupWindowEnd,
      String imageUrl, boolean safetyDeclared, String status,
      boolean urgent, Instant createdAt, Instant updatedAt
  ) {}

  public record RequestView(
      Long id, Long donationId, String donationTitle, String category, String unit,
      String pickupAddress, String city, Instant collectionDeadline,
      Long donorId, String donorName,
      Long recipientId, String recipientName, boolean recipientVerified,
      BigDecimal quantity, String status, String notes, String rejectionReason,
      Instant receivedConfirmedAt, String inspectionNotes,
      Long assignmentId, String assignmentStatus, String volunteerName,
      String pickupOtp, String deliveryOtp,
      Instant pickupOtpExpiresAt, Instant deliveryOtpExpiresAt,
      Instant createdAt, Instant updatedAt
  ) {}

  public record AssignmentView(
      Long id, Long requestId, Long donationId, String donationTitle, String category,
      String dietaryInformation, String storageConditions, String allergens, String additionalInstructions,
      BigDecimal quantity, String unit, Instant collectionDeadline,
      String donorName, String pickupAddress, String donorCity, String donorPhone,
      BigDecimal pickupLatitude, BigDecimal pickupLongitude,
      String recipientName, String deliveryAddress, String recipientCity, String recipientPhone,
      BigDecimal recipientLatitude, BigDecimal recipientLongitude,
      Long volunteerId, String volunteerName, String status,
      String pickupOtp, String deliveryOtp,
      Instant pickupConfirmedAt, Instant deliveredAt, Instant completedAt,
      String notes, Instant createdAt, Instant updatedAt, String imageUrl
  ) {}

  public record DeliveryArrangementView(
      Long id, Long requestId, String method, String status, String representativeName,
      String instructions, Instant estimatedArrival, Instant pickupOtpExpiresAt,
      Instant confirmedAt, Instant deliveredAt, String oneTimePickupCode,
      Instant createdAt, Instant updatedAt
  ) {}

  public record RouteEstimate(long distanceMeters, String duration) {}

  public record HistoryView(
      Long id, Long donationId, Long requestId, String fromStatus, String toStatus,
      String changedByName, String note, Instant createdAt
  ) {}

  public record NotificationView(
      Long id, String title, String message, String type, String link, boolean read, Instant createdAt
  ) {}

  public record ReportView(
      Long id, Long reporterId, String reporterName, Long donationId, String donationTitle,
      Long reportedUserId, String reportedUserName, String subject, String description,
      String status, String resolutionNote, Instant createdAt, Instant updatedAt
  ) {}

  public record PublicImpactResponse(
      BigDecimal totalFoodRescuedKg,
      BigDecimal estimatedMealsProvided,
      long completedDonations,
      long activeDonations,
      long supportedOrganizations,
      long activeDonors,
      long activeVolunteers,
      List<CategoryCount> categories
  ) {}

  public record CategoryCount(String category, long count) {}
}
