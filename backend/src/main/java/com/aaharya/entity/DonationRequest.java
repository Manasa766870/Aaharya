package com.aaharya.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "donation_requests")
public class DonationRequest {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "donation_id")
  private Donation donation;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "recipient_id")
  private User recipient;

  @Column(nullable = false, precision = 12, scale = 2)
  private BigDecimal quantity;

  @Column(nullable = false)
  private String status = "REQUESTED";

  private String notes;

  @Column(name = "rejection_reason")
  private String rejectionReason;

  @Column(name = "received_confirmed_at")
  private Instant receivedConfirmedAt;

  @Column(name = "inspection_notes")
  private String inspectionNotes;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  @PreUpdate
  void onUpdate() {
    this.updatedAt = Instant.now();
  }

  public Long getId() { return id; }
  public Donation getDonation() { return donation; }
  public void setDonation(Donation donation) { this.donation = donation; }
  public User getRecipient() { return recipient; }
  public void setRecipient(User recipient) { this.recipient = recipient; }
  public BigDecimal getQuantity() { return quantity; }
  public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public String getNotes() { return notes; }
  public void setNotes(String notes) { this.notes = notes; }
  public String getRejectionReason() { return rejectionReason; }
  public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
  public Instant getReceivedConfirmedAt() { return receivedConfirmedAt; }
  public void setReceivedConfirmedAt(Instant receivedConfirmedAt) { this.receivedConfirmedAt = receivedConfirmedAt; }
  public String getInspectionNotes() { return inspectionNotes; }
  public void setInspectionNotes(String inspectionNotes) { this.inspectionNotes = inspectionNotes; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
}
