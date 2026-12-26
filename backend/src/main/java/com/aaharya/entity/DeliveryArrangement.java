package com.aaharya.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "delivery_arrangements")
public class DeliveryArrangement {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @OneToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "request_id", nullable = false, unique = true)
  private DonationRequest request;

  @Column(nullable = false)
  private String method;

  @Column(nullable = false)
  private String status;

  @Column(name = "representative_name")
  private String representativeName;

  @Column(length = 500)
  private String instructions;

  @Column(name = "estimated_arrival")
  private Instant estimatedArrival;

  @Column(name = "pickup_otp_hash")
  private String pickupOtpHash;

  @Column(name = "pickup_otp_expires_at")
  private Instant pickupOtpExpiresAt;

  @Column(name = "confirmed_at")
  private Instant confirmedAt;

  @Column(name = "delivered_at")
  private Instant deliveredAt;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  @PreUpdate
  void onUpdate() { this.updatedAt = Instant.now(); }

  public Long getId() { return id; }
  public DonationRequest getRequest() { return request; }
  public void setRequest(DonationRequest request) { this.request = request; }
  public String getMethod() { return method; }
  public void setMethod(String method) { this.method = method; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public String getRepresentativeName() { return representativeName; }
  public void setRepresentativeName(String representativeName) { this.representativeName = representativeName; }
  public String getInstructions() { return instructions; }
  public void setInstructions(String instructions) { this.instructions = instructions; }
  public Instant getEstimatedArrival() { return estimatedArrival; }
  public void setEstimatedArrival(Instant estimatedArrival) { this.estimatedArrival = estimatedArrival; }
  public String getPickupOtpHash() { return pickupOtpHash; }
  public void setPickupOtpHash(String pickupOtpHash) { this.pickupOtpHash = pickupOtpHash; }
  public Instant getPickupOtpExpiresAt() { return pickupOtpExpiresAt; }
  public void setPickupOtpExpiresAt(Instant pickupOtpExpiresAt) { this.pickupOtpExpiresAt = pickupOtpExpiresAt; }
  public Instant getConfirmedAt() { return confirmedAt; }
  public void setConfirmedAt(Instant confirmedAt) { this.confirmedAt = confirmedAt; }
  public Instant getDeliveredAt() { return deliveredAt; }
  public void setDeliveredAt(Instant deliveredAt) { this.deliveredAt = deliveredAt; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
}
