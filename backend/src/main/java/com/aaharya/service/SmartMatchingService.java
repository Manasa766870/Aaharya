package com.aaharya.service;

import com.aaharya.entity.Donation;
import com.aaharya.entity.RecipientProfile;
import com.aaharya.entity.User;
import com.aaharya.entity.UserRole;
import com.aaharya.repository.RecipientProfileRepository;
import com.aaharya.repository.UserRepository;
import org.springframework.stereotype.Service;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class SmartMatchingService {
  private final UserRepository users;
  private final RecipientProfileRepository recipientProfiles;

  public SmartMatchingService(UserRepository users, RecipientProfileRepository recipientProfiles) {
    this.users = users;
    this.recipientProfiles = recipientProfiles;
  }

  public boolean isUrgent(Donation d, int warningHours) {
    Instant deadline = d.getCollectionDeadline() != null ? d.getCollectionDeadline() : d.getExpiresAt();
    if (deadline == null) return false;
    long minutesLeft = Duration.between(Instant.now(), deadline).toMinutes();
    return minutesLeft > 0 && minutesLeft <= warningHours * 60L;
  }

  public boolean isExpired(Donation d) {
    Instant deadline = d.getCollectionDeadline() != null ? d.getCollectionDeadline() : d.getExpiresAt();
    return deadline != null && deadline.isBefore(Instant.now());
  }

  public List<MatchResult> recommendRecipients(Donation donation) {
    List<User> recipients = users.findByRoleOrderByCreatedAtDesc(UserRole.RECIPIENT);
    List<MatchResult> results = new ArrayList<>();
    for (User recipient : recipients) {
      if (!recipient.isActive()) continue;
      RecipientProfile profile = recipientProfiles.findByUser(recipient).orElse(null);
      int score = 0;
      List<String> reasons = new ArrayList<>();

      if (recipient.isVerified()) {
        score += 25;
        reasons.add("Verified organization");
      }
      String recCity = profile != null && profile.getCity() != null ? profile.getCity() : recipient.getCity();
      if (donation.getCity() != null && recCity != null && donation.getCity().equalsIgnoreCase(recCity.trim())) {
        score += 40;
        reasons.add("Same city (" + recCity + ")");
      }
      if (profile != null && profile.getCapacityMeals() != null && profile.getCapacityMeals() > 0) {
        score += 20;
        reasons.add("Meal capacity: " + profile.getCapacityMeals());
      }
      if (profile != null && profile.getDietaryPreferences() != null && donation.getCategory() != null
          && profile.getDietaryPreferences().toLowerCase().contains(donation.getCategory().toLowerCase())) {
        score += 15;
        reasons.add("Matches food category preference");
      }
      if (score == 0) {
        score = 10;
        reasons.add("Active recipient on platform");
      }
      results.add(new MatchResult(
          recipient.getId(),
          recipient.getOrganizationName() != null ? recipient.getOrganizationName() : recipient.getName(),
          recCity,
          recipient.isVerified(),
          score,
          String.join(" · ", reasons)
      ));
    }
    results.sort(Comparator.comparingInt(MatchResult::score).reversed());
    return results.stream().limit(5).toList();
  }

  public record MatchResult(Long recipientId, String organizationName, String city, boolean verified, int score, String reason) {}
}
