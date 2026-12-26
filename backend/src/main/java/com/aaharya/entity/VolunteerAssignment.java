package com.aaharya.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "volunteer_assignments")
public class VolunteerAssignment {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @OneToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "request_id", unique = true)
  private DonationRequest request;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "donation_id")
  private Donation donation;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "volunteer_id")
  private User volunteer;

  @Column(nullable = false)
  private String status = "AVAILABLE";

  @Column(name = "volunteer_decline_count", nullable = false)
  private int volunteerDeclineCount;

  @Column(name = "pickup_otp")
  private String pickupOtp;

  @Column(name = "delivery_otp")
  private String deliveryOtp;

  @Column(name = "pickup_otp_expires_at")
  private Instant pickupOtpExpiresAt;

  @Column(name = "delivery_otp_expires_at")
  private Instant deliveryOtpExpiresAt;

  @Column(name = "pickup_confirmed_at")
  private Instant pickupConfirmedAt;

  @Column(name = "delivered_at")
  private Instant deliveredAt;

  @Column(name = "completed_at")
  private Instant completedAt;

  @Column(name = "offered_at")
  private Instant offeredAt;

  @Column(name = "pickup_attempt_count", nullable = false)
  private int pickupAttemptCount;

  @Column(name = "delivery_attempt_count", nullable = false)
  private int deliveryAttemptCount;

  @Column(name = "otp_locked_until")
  private Instant otpLockedUntil;

  @Column(name = "pickup_otp_hash")
  private String pickupOtpHash;

  @Column(name = "delivery_otp_hash")
  private String deliveryOtpHash;

  @Column(name = "tracking_active", nullable = false)
  private boolean trackingActive;

  @Column(name = "tracking_started_at")
  private Instant trackingStartedAt;

  @Column(name = "tracking_stopped_at")
  private Instant trackingStoppedAt;

  private String notes;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  @PreUpdate
  void onUpdate() { this.updatedAt = Instant.now(); }

  public Long getId() { return id; }
  public DonationRequest getRequest() { return request; }
  public void setRequest(DonationRequest request) { this.request = request; }
  public Donation getDonation() { return donation; }
  public void setDonation(Donation donation) { this.donation = donation; }
  public User getVolunteer() { return volunteer; }
  public void setVolunteer(User volunteer) { this.volunteer = volunteer; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public int getVolunteerDeclineCount() { return volunteerDeclineCount; }
  public void setVolunteerDeclineCount(int volunteerDeclineCount) { this.volunteerDeclineCount = volunteerDeclineCount; }
  public String getPickupOtp() { return pickupOtp; }
  public void setPickupOtp(String pickupOtp) { this.pickupOtp = pickupOtp; }
  public String getDeliveryOtp() { return deliveryOtp; }
  public void setDeliveryOtp(String deliveryOtp) { this.deliveryOtp = deliveryOtp; }
  public Instant getPickupOtpExpiresAt() { return pickupOtpExpiresAt; }
  public void setPickupOtpExpiresAt(Instant pickupOtpExpiresAt) { this.pickupOtpExpiresAt = pickupOtpExpiresAt; }
  public Instant getDeliveryOtpExpiresAt() { return deliveryOtpExpiresAt; }
  public void setDeliveryOtpExpiresAt(Instant deliveryOtpExpiresAt) { this.deliveryOtpExpiresAt = deliveryOtpExpiresAt; }
  public Instant getPickupConfirmedAt() { return pickupConfirmedAt; }
  public void setPickupConfirmedAt(Instant pickupConfirmedAt) { this.pickupConfirmedAt = pickupConfirmedAt; }
  public Instant getDeliveredAt() { return deliveredAt; }
  public void setDeliveredAt(Instant deliveredAt) { this.deliveredAt = deliveredAt; }
  public Instant getCompletedAt() { return completedAt; }
  public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
  public Instant getOfferedAt() { return offeredAt; }
  public void setOfferedAt(Instant offeredAt) { this.offeredAt = offeredAt; }
  public int getPickupAttemptCount() { return pickupAttemptCount; }
  public void setPickupAttemptCount(int pickupAttemptCount) { this.pickupAttemptCount = pickupAttemptCount; }
  public int getDeliveryAttemptCount() { return deliveryAttemptCount; }
  public void setDeliveryAttemptCount(int deliveryAttemptCount) { this.deliveryAttemptCount = deliveryAttemptCount; }
  public Instant getOtpLockedUntil() { return otpLockedUntil; }
  public void setOtpLockedUntil(Instant otpLockedUntil) { this.otpLockedUntil = otpLockedUntil; }
  public String getPickupOtpHash() { return pickupOtpHash; }
  public void setPickupOtpHash(String pickupOtpHash) { this.pickupOtpHash = pickupOtpHash; }
  public String getDeliveryOtpHash() { return deliveryOtpHash; }
  public void setDeliveryOtpHash(String deliveryOtpHash) { this.deliveryOtpHash = deliveryOtpHash; }
  public boolean isTrackingActive() { return trackingActive; }
  public void setTrackingActive(boolean trackingActive) { this.trackingActive = trackingActive; }
  public Instant getTrackingStartedAt() { return trackingStartedAt; }
  public void setTrackingStartedAt(Instant trackingStartedAt) { this.trackingStartedAt = trackingStartedAt; }
  public Instant getTrackingStoppedAt() { return trackingStoppedAt; }
  public void setTrackingStoppedAt(Instant trackingStoppedAt) { this.trackingStoppedAt = trackingStoppedAt; }
  public String getNotes() { return notes; }
  public void setNotes(String notes) { this.notes = notes; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
}
