package com.aaharya.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "feedback")
public class Feedback {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "donation_id")
  private Donation donation;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "from_user_id")
  private User fromUser;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "to_user_id")
  private User toUser;

  @Column(nullable = false)
  private int rating;

  @Column(columnDefinition = "TEXT")
  private String comment;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  public Long getId() { return id; }
  public Donation getDonation() { return donation; }
  public void setDonation(Donation donation) { this.donation = donation; }
  public User getFromUser() { return fromUser; }
  public void setFromUser(User fromUser) { this.fromUser = fromUser; }
  public User getToUser() { return toUser; }
  public void setToUser(User toUser) { this.toUser = toUser; }
  public int getRating() { return rating; }
  public void setRating(int rating) { this.rating = rating; }
  public String getComment() { return comment; }
  public void setComment(String comment) { this.comment = comment; }
  public Instant getCreatedAt() { return createdAt; }
}
