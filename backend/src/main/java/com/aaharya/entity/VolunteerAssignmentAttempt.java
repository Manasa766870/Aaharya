package com.aaharya.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "volunteer_assignment_attempts")
public class VolunteerAssignmentAttempt {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "assignment_id")
  private VolunteerAssignment assignment;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "volunteer_id")
  private User volunteer;

  @Column(nullable = false)
  private String outcome;

  private String reason;

  @Column(name = "offered_at", nullable = false)
  private Instant offeredAt = Instant.now();

  @Column(name = "responded_at")
  private Instant respondedAt;

  public Long getId() { return id; }
  public VolunteerAssignment getAssignment() { return assignment; }
  public void setAssignment(VolunteerAssignment assignment) { this.assignment = assignment; }
  public User getVolunteer() { return volunteer; }
  public void setVolunteer(User volunteer) { this.volunteer = volunteer; }
  public String getOutcome() { return outcome; }
  public void setOutcome(String outcome) { this.outcome = outcome; }
  public String getReason() { return reason; }
  public void setReason(String reason) { this.reason = reason; }
  public Instant getOfferedAt() { return offeredAt; }
  public void setOfferedAt(Instant offeredAt) { this.offeredAt = offeredAt; }
  public Instant getRespondedAt() { return respondedAt; }
  public void setRespondedAt(Instant respondedAt) { this.respondedAt = respondedAt; }
}
