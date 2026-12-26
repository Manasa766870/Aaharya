package com.aaharya.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "food_donations")
public class Donation {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "donor_id")
  private User donor;

  @Column(nullable = false)
  private String title;

  private String category;

  @Column(columnDefinition = "TEXT")
  private String description;

  @Column(nullable = false, precision = 12, scale = 2)
  private BigDecimal quantity;

  @Column(nullable = false)
  private String unit;

  @Column(name = "available_quantity", nullable = false, precision = 12, scale = 2)
  private BigDecimal availableQuantity;

  @Column(name = "estimated_servings")
  private Integer estimatedServings;

  @Column(name = "dietary_information")
  private String dietaryInformation;

  @Column(name = "additional_instructions", length = 500)
  private String additionalInstructions;

  @Column(name = "collection_deadline")
  private Instant collectionDeadline;

  @Column(name = "pickup_address")
  private String pickupAddress;

  @Column(name = "pickup_latitude", precision = 10, scale = 7)
  private BigDecimal pickupLatitude;

  @Column(name = "pickup_longitude", precision = 10, scale = 7)
  private BigDecimal pickupLongitude;

  private String city;

  @Column(name = "prepared_at")
  private Instant preparedAt;

  @Column(name = "expires_at")
  private Instant expiresAt;

  @Column(name = "storage_conditions")
  private String storageConditions;

  private String allergens;

  @Column(name = "pickup_window_start")
  private Instant pickupWindowStart;

  @Column(name = "pickup_window_end")
  private Instant pickupWindowEnd;

  @Column(name = "image_url")
  private String imageUrl;

  @Column(name = "safety_declared", nullable = false)
  private boolean safetyDeclared;

  @Column(nullable = false)
  private String status = "POSTED";

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  @PreUpdate
  void onUpdate() {
    this.updatedAt = Instant.now();
  }

  public Long getId() { return id; }
  public User getDonor() { return donor; }
  public void setDonor(User donor) { this.donor = donor; }
  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }
  public String getCategory() { return category; }
  public void setCategory(String category) { this.category = category; }
  public String getDescription() { return description; }
  public void setDescription(String description) { this.description = description; }
  public BigDecimal getQuantity() { return quantity; }
  public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }
  public String getUnit() { return unit; }
  public void setUnit(String unit) { this.unit = unit; }
  public BigDecimal getAvailableQuantity() { return availableQuantity; }
  public void setAvailableQuantity(BigDecimal availableQuantity) { this.availableQuantity = availableQuantity; }
  public Integer getEstimatedServings() { return estimatedServings; }
  public void setEstimatedServings(Integer estimatedServings) { this.estimatedServings = estimatedServings; }
  public String getDietaryInformation() { return dietaryInformation; }
  public void setDietaryInformation(String dietaryInformation) { this.dietaryInformation = dietaryInformation; }
  public String getAdditionalInstructions() { return additionalInstructions; }
  public void setAdditionalInstructions(String additionalInstructions) { this.additionalInstructions = additionalInstructions; }
  public Instant getCollectionDeadline() { return collectionDeadline; }
  public void setCollectionDeadline(Instant collectionDeadline) { this.collectionDeadline = collectionDeadline; }
  public String getPickupAddress() { return pickupAddress; }
  public void setPickupAddress(String pickupAddress) { this.pickupAddress = pickupAddress; }
  public BigDecimal getPickupLatitude() { return pickupLatitude; }
  public void setPickupLatitude(BigDecimal pickupLatitude) { this.pickupLatitude = pickupLatitude; }
  public BigDecimal getPickupLongitude() { return pickupLongitude; }
  public void setPickupLongitude(BigDecimal pickupLongitude) { this.pickupLongitude = pickupLongitude; }
  public String getCity() { return city; }
  public void setCity(String city) { this.city = city; }
  public Instant getPreparedAt() { return preparedAt; }
  public void setPreparedAt(Instant preparedAt) { this.preparedAt = preparedAt; }
  public Instant getExpiresAt() { return expiresAt; }
  public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
  public String getStorageConditions() { return storageConditions; }
  public void setStorageConditions(String storageConditions) { this.storageConditions = storageConditions; }
  public String getAllergens() { return allergens; }
  public void setAllergens(String allergens) { this.allergens = allergens; }
  public Instant getPickupWindowStart() { return pickupWindowStart; }
  public void setPickupWindowStart(Instant pickupWindowStart) { this.pickupWindowStart = pickupWindowStart; }
  public Instant getPickupWindowEnd() { return pickupWindowEnd; }
  public void setPickupWindowEnd(Instant pickupWindowEnd) { this.pickupWindowEnd = pickupWindowEnd; }
  public String getImageUrl() { return imageUrl; }
  public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
  public boolean isSafetyDeclared() { return safetyDeclared; }
  public void setSafetyDeclared(boolean safetyDeclared) { this.safetyDeclared = safetyDeclared; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public Instant getCreatedAt() { return createdAt; }
  public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
