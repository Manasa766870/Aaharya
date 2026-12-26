package com.aaharya.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "delivery_location_updates")
public class DeliveryLocationUpdate {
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
  private BigDecimal latitude;

  @Column(nullable = false)
  private BigDecimal longitude;

  @Column(name = "accuracy_meters")
  private BigDecimal accuracyMeters;

  @Column(name = "recorded_at", nullable = false)
  private Instant recordedAt = Instant.now();

  public Long getId() { return id; }
  public VolunteerAssignment getAssignment() { return assignment; }
  public void setAssignment(VolunteerAssignment assignment) { this.assignment = assignment; }
  public User getVolunteer() { return volunteer; }
  public void setVolunteer(User volunteer) { this.volunteer = volunteer; }
  public BigDecimal getLatitude() { return latitude; }
  public void setLatitude(BigDecimal latitude) { this.latitude = latitude; }
  public BigDecimal getLongitude() { return longitude; }
  public void setLongitude(BigDecimal longitude) { this.longitude = longitude; }
  public BigDecimal getAccuracyMeters() { return accuracyMeters; }
  public void setAccuracyMeters(BigDecimal accuracyMeters) { this.accuracyMeters = accuracyMeters; }
  public Instant getRecordedAt() { return recordedAt; }
  public void setRecordedAt(Instant recordedAt) { this.recordedAt = recordedAt; }
}
