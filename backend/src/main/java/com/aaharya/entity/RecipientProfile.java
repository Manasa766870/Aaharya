package com.aaharya.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "recipient_profiles")
public class RecipientProfile {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @OneToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id", unique = true)
  private User user;

  @Column(name = "organization_name", nullable = false)
  private String organizationName;

  @Column(name = "organization_type", nullable = false)
  private String organizationType;

  @Column(name = "registration_number")
  private String registrationNumber;

  @Column(name = "capacity_meals")
  private Integer capacityMeals;

  @Column(name = "dietary_preferences")
  private String dietaryPreferences;

  private String phone;
  private String address;
  private String city;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  @PreUpdate
  void onUpdate() { this.updatedAt = Instant.now(); }

  public Long getId() { return id; }
  public User getUser() { return user; }
  public void setUser(User user) { this.user = user; }
  public String getOrganizationName() { return organizationName; }
  public void setOrganizationName(String organizationName) { this.organizationName = organizationName; }
  public String getOrganizationType() { return organizationType; }
  public void setOrganizationType(String organizationType) { this.organizationType = organizationType; }
  public String getRegistrationNumber() { return registrationNumber; }
  public void setRegistrationNumber(String registrationNumber) { this.registrationNumber = registrationNumber; }
  public Integer getCapacityMeals() { return capacityMeals; }
  public void setCapacityMeals(Integer capacityMeals) { this.capacityMeals = capacityMeals; }
  public String getDietaryPreferences() { return dietaryPreferences; }
  public void setDietaryPreferences(String dietaryPreferences) { this.dietaryPreferences = dietaryPreferences; }
  public String getPhone() { return phone; }
  public void setPhone(String phone) { this.phone = phone; }
  public String getAddress() { return address; }
  public void setAddress(String address) { this.address = address; }
  public String getCity() { return city; }
  public void setCity(String city) { this.city = city; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
}
