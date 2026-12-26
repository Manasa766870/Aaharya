package com.aaharya.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "delivery_incidents")
public class DeliveryIncident {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "assignment_id")
  private VolunteerAssignment assignment;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "reporter_id")
  private User reporter;

  @Column(name = "incident_type", nullable = false)
  private String incidentType;

  @Column(nullable = false, columnDefinition = "TEXT")
  private String description;

  @Column(nullable = false)
  private String status = "OPEN";

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  @PreUpdate
  void onUpdate() { this.updatedAt = Instant.now(); }

  public Long getId() { return id; }
  public VolunteerAssignment getAssignment() { return assignment; }
  public void setAssignment(VolunteerAssignment assignment) { this.assignment = assignment; }
  public User getReporter() { return reporter; }
  public void setReporter(User reporter) { this.reporter = reporter; }
  public String getIncidentType() { return incidentType; }
  public void setIncidentType(String incidentType) { this.incidentType = incidentType; }
  public String getDescription() { return description; }
  public void setDescription(String description) { this.description = description; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
}
