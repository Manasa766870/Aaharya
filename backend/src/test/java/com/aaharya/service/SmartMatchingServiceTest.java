package com.aaharya.service;

import com.aaharya.entity.Donation;
import org.junit.jupiter.api.Test;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.junit.jupiter.api.Assertions.*;

class SmartMatchingServiceTest {
  private final SmartMatchingService service = new SmartMatchingService(null, null);

  @Test
  void detectsUrgentDonationWithinWarningWindow() {
    Donation d = new Donation();
    d.setCollectionDeadline(Instant.now().plus(2, ChronoUnit.HOURS));
    assertTrue(service.isUrgent(d, 4));
    assertFalse(service.isExpired(d));
  }

  @Test
  void doesNotFlagUrgentWhenPlentyOfTimeRemains() {
    Donation d = new Donation();
    d.setCollectionDeadline(Instant.now().plus(12, ChronoUnit.HOURS));
    assertFalse(service.isUrgent(d, 4));
    assertFalse(service.isExpired(d));
  }

  @Test
  void detectsExpiredDonationAfterDeadline() {
    Donation d = new Donation();
    d.setCollectionDeadline(Instant.now().minus(1, ChronoUnit.HOURS));
    assertTrue(service.isExpired(d));
    assertFalse(service.isUrgent(d, 4));
  }
}
