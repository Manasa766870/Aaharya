package com.aaharya.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "reports")
public class Report {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "reporter_id")
  private User reporter;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "donation_id")
  private Donation donation;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "reported_user_id")
  private User reportedUser;

  @Column(nullable = false)
  private String subject;

  @Column(nullable = false, columnDefinition = "TEXT")
  private String description;

  @Column(nullable = false)
  private String status = "OPEN";

  @Column(name = "resolution_note", columnDefinition = "TEXT")
  private String resolutionNote;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  @PreUpdate
  void onUpdate() { this.updatedAt = Instant.now(); }

  public Long getId() { return id; }
  public User getReporter() { return reporter; }
  public void setReporter(User reporter) { this.reporter = reporter; }
  public Donation getDonation() { return donation; }
  public void setDonation(Donation donation) { this.donation = donation; }
  public User getReportedUser() { return reportedUser; }
  public void setReportedUser(User reportedUser) { this.reportedUser = reportedUser; }
  public String getSubject() { return subject; }
  public void setSubject(String subject) { this.subject = subject; }
  public String getDescription() { return description; }
  public void setDescription(String description) { this.description = description; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public String getResolutionNote() { return resolutionNote; }
  public void setResolutionNote(String resolutionNote) { this.resolutionNote = resolutionNote; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
}
