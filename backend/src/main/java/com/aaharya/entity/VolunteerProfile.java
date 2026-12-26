package com.aaharya.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "volunteer_profiles")
public class VolunteerProfile {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @OneToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id", unique = true)
  private User user;

  private String phone;

  @Column(name = "service_area")
  private String serviceArea;

  private String city;

  @Column(name = "vehicle_type")
  private String vehicleType;

  @Column(name = "max_delivery_distance_km")
  private BigDecimal maxDeliveryDistanceKm;

  @Column(name = "max_carrying_capacity_kg")
  private BigDecimal maxCarryingCapacityKg;

  @Column(name = "emergency_contact")
  private String emergencyContact;

  @Column(name = "available_days")
  private String availableDays;

  @Column(name = "available_times")
  private String availableTimes;

  @Column(name = "profile_photo_url")
  private String profilePhotoUrl;

  @Column(name = "availability_status", nullable = false)
  private String availabilityStatus = "AVAILABLE";

  @Column(name = "last_availability_update")
  private Instant lastAvailabilityUpdate = Instant.now();

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  @PreUpdate
  void onUpdate() { this.updatedAt = Instant.now(); }

  public Long getId() { return id; }
  public User getUser() { return user; }
  public void setUser(User user) { this.user = user; }
  public String getPhone() { return phone; }
  public void setPhone(String phone) { this.phone = phone; }
  public String getServiceArea() { return serviceArea; }
  public void setServiceArea(String serviceArea) { this.serviceArea = serviceArea; }
  public String getCity() { return city; }
  public void setCity(String city) { this.city = city; }
  public String getVehicleType() { return vehicleType; }
  public void setVehicleType(String vehicleType) { this.vehicleType = vehicleType; }
  public BigDecimal getMaxDeliveryDistanceKm() { return maxDeliveryDistanceKm; }
  public void setMaxDeliveryDistanceKm(BigDecimal maxDeliveryDistanceKm) { this.maxDeliveryDistanceKm = maxDeliveryDistanceKm; }
  public BigDecimal getMaxCarryingCapacityKg() { return maxCarryingCapacityKg; }
  public void setMaxCarryingCapacityKg(BigDecimal maxCarryingCapacityKg) { this.maxCarryingCapacityKg = maxCarryingCapacityKg; }
  public String getEmergencyContact() { return emergencyContact; }
  public void setEmergencyContact(String emergencyContact) { this.emergencyContact = emergencyContact; }
  public String getAvailableDays() { return availableDays; }
  public void setAvailableDays(String availableDays) { this.availableDays = availableDays; }
  public String getAvailableTimes() { return availableTimes; }
  public void setAvailableTimes(String availableTimes) { this.availableTimes = availableTimes; }
  public String getProfilePhotoUrl() { return profilePhotoUrl; }
  public void setProfilePhotoUrl(String profilePhotoUrl) { this.profilePhotoUrl = profilePhotoUrl; }
  public String getAvailabilityStatus() { return availabilityStatus; }
  public void setAvailabilityStatus(String availabilityStatus) { this.availabilityStatus = availabilityStatus; }
  public Instant getLastAvailabilityUpdate() { return lastAvailabilityUpdate; }
  public void setLastAvailabilityUpdate(Instant lastAvailabilityUpdate) { this.lastAvailabilityUpdate = lastAvailabilityUpdate; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
}
