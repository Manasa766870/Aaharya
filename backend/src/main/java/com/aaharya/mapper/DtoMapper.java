package com.aaharya.mapper;

import com.aaharya.dto.response.ApiDtos.*;
import com.aaharya.entity.*;

public final class DtoMapper {
  private DtoMapper() {}

  public static UserSummary toUserSummary(User u) {
    return new UserSummary(
        u.getId(), u.getName(), u.getEmail(), u.getRole().name(),
        u.getOrganizationName(), u.getPhone(), u.getCity(), u.getAddress(),
        u.isVerified(), u.isActive(), u.getCreatedAt()
    );
  }

  public static DonationView toDonationView(Donation d, boolean urgent) {
    return toDonationView(d, urgent, true);
  }

  public static DonationView toDonationView(Donation d, boolean urgent, boolean showExactLocation) {
    User donor = d.getDonor();
    return new DonationView(
        d.getId(), donor.getId(),
        donor.getOrganizationName() != null && !donor.getOrganizationName().isBlank() ? donor.getOrganizationName() : donor.getName(),
        donor.isVerified(),
        d.getTitle(), d.getCategory(), d.getDescription(),
        d.getQuantity(), d.getAvailableQuantity(), d.getUnit(),
        d.getEstimatedServings(), d.getDietaryInformation(), d.getAdditionalInstructions(),
        d.getCollectionDeadline(), showExactLocation ? d.getPickupAddress() : null, d.getCity(),
        showExactLocation ? d.getPickupLatitude() : null, showExactLocation ? d.getPickupLongitude() : null,
        d.getPreparedAt(), d.getExpiresAt(), d.getStorageConditions(),
        d.getAllergens(), d.getPickupWindowStart(), d.getPickupWindowEnd(),
        d.getImageUrl(), d.isSafetyDeclared(), d.getStatus(),
        urgent, d.getCreatedAt(), d.getUpdatedAt()
    );
  }

  public static RequestView toRequestView(DonationRequest r, VolunteerAssignment assignment) {
    return toRequestView(r, assignment, false, false);
  }

  public static RequestView toRequestView(
      DonationRequest r,
      VolunteerAssignment assignment,
      boolean includePickupOtp,
      boolean includeDeliveryOtp
  ) {
    Donation d = r.getDonation();
    User rec = r.getRecipient();
    User donor = d.getDonor();
    return new RequestView(
        r.getId(), d.getId(), d.getTitle(), d.getCategory(), d.getUnit(),
        d.getPickupAddress(), d.getCity(), d.getCollectionDeadline(),
        donor.getId(),
        donor.getOrganizationName() != null && !donor.getOrganizationName().isBlank() ? donor.getOrganizationName() : donor.getName(),
        rec.getId(),
        rec.getOrganizationName() != null && !rec.getOrganizationName().isBlank() ? rec.getOrganizationName() : rec.getName(),
        rec.isVerified(),
        r.getQuantity(), r.getStatus(), r.getNotes(), r.getRejectionReason(),
        r.getReceivedConfirmedAt(), r.getInspectionNotes(),
        assignment != null ? assignment.getId() : null,
        assignment != null ? assignment.getStatus() : null,
        assignment != null && assignment.getVolunteer() != null ? assignment.getVolunteer().getName() : null,
        assignment != null && includePickupOtp
            && ("AVAILABLE".equals(assignment.getStatus()) || "ASSIGNED".equals(assignment.getStatus()))
            ? assignment.getPickupOtp() : null,
        assignment != null && includeDeliveryOtp && "PICKED_UP".equals(assignment.getStatus())
            ? assignment.getDeliveryOtp() : null,
        assignment != null ? assignment.getPickupOtpExpiresAt() : null,
        assignment != null ? assignment.getDeliveryOtpExpiresAt() : null,
        r.getCreatedAt(), r.getUpdatedAt()
    );
  }

  public static AssignmentView toAssignmentView(VolunteerAssignment a, boolean includeOtps) {
    return toAssignmentView(a, includeOtps, includeOtps, true);
  }

  public static AssignmentView toAssignmentView(VolunteerAssignment a, boolean includeOtps, boolean includeContactDetails) {
    return toAssignmentView(a, includeOtps, includeOtps, includeContactDetails);
  }

  public static AssignmentView toAssignmentView(
      VolunteerAssignment a,
      boolean includePickupOtp,
      boolean includeDeliveryOtp,
      boolean includeContactDetails
  ) {
    Donation d = a.getDonation();
    DonationRequest r = a.getRequest();
    User donor = d.getDonor();
    User rec = r.getRecipient();
    return new AssignmentView(
        a.getId(), r.getId(), d.getId(), d.getTitle(), d.getCategory(),
        d.getDietaryInformation(), d.getStorageConditions(), d.getAllergens(), d.getAdditionalInstructions(),
        r.getQuantity(), d.getUnit(), d.getCollectionDeadline(),
        donor.getOrganizationName() != null && !donor.getOrganizationName().isBlank() ? donor.getOrganizationName() : donor.getName(),
        d.getPickupAddress(), d.getCity(), includeContactDetails ? donor.getPhone() : null,
        d.getPickupLatitude(), d.getPickupLongitude(),
        rec.getOrganizationName() != null && !rec.getOrganizationName().isBlank() ? rec.getOrganizationName() : rec.getName(),
        rec.getAddress(), rec.getCity(), includeContactDetails ? rec.getPhone() : null,
        rec.getLatitude(), rec.getLongitude(),
        a.getVolunteer() != null ? a.getVolunteer().getId() : null,
        a.getVolunteer() != null ? a.getVolunteer().getName() : null,
        a.getStatus(),
        includePickupOtp && ("AVAILABLE".equals(a.getStatus()) || "ASSIGNED".equals(a.getStatus()))
            ? a.getPickupOtp() : null,
        includeDeliveryOtp && "PICKED_UP".equals(a.getStatus()) ? a.getDeliveryOtp() : null,
        a.getPickupConfirmedAt(), a.getDeliveredAt(), a.getCompletedAt(),
        a.getNotes(), a.getCreatedAt(), a.getUpdatedAt()
    );
  }

  public static DeliveryArrangementView toDeliveryArrangementView(DeliveryArrangement a, String oneTimePickupCode) {
    return new DeliveryArrangementView(
        a.getId(), a.getRequest().getId(), a.getMethod(), a.getStatus(),
        a.getRepresentativeName(), a.getInstructions(), a.getEstimatedArrival(),
        a.getPickupOtpExpiresAt(), a.getConfirmedAt(), a.getDeliveredAt(),
        oneTimePickupCode, a.getCreatedAt(), a.getUpdatedAt()
    );
  }

  public static HistoryView toHistoryView(DonationStatusHistory h) {
    return new HistoryView(
        h.getId(), h.getDonation().getId(),
        h.getRequest() != null ? h.getRequest().getId() : null,
        h.getFromStatus(), h.getToStatus(),
        h.getChangedBy() != null ? h.getChangedBy().getName() : "System",
        h.getNote(), h.getCreatedAt()
    );
  }

  public static NotificationView toNotificationView(Notification n) {
    return new NotificationView(n.getId(), n.getTitle(), n.getMessage(), n.getType(), n.getLink(), n.isRead(), n.getCreatedAt());
  }

  public static ReportView toReportView(Report r) {
    return new ReportView(
        r.getId(),
        r.getReporter().getId(), r.getReporter().getName(),
        r.getDonation() != null ? r.getDonation().getId() : null,
        r.getDonation() != null ? r.getDonation().getTitle() : null,
        r.getReportedUser() != null ? r.getReportedUser().getId() : null,
        r.getReportedUser() != null ? r.getReportedUser().getName() : null,
        r.getSubject(), r.getDescription(), r.getStatus(), r.getResolutionNote(),
        r.getCreatedAt(), r.getUpdatedAt()
    );
  }
}
