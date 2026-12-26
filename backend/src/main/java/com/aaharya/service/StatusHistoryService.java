package com.aaharya.service;

import com.aaharya.entity.Donation;
import com.aaharya.entity.DonationRequest;
import com.aaharya.entity.DonationStatusHistory;
import com.aaharya.entity.User;
import com.aaharya.repository.DonationStatusHistoryRepository;
import org.springframework.stereotype.Service;

@Service
public class StatusHistoryService {
  private final DonationStatusHistoryRepository historyRepo;

  public StatusHistoryService(DonationStatusHistoryRepository historyRepo) {
    this.historyRepo = historyRepo;
  }

  public void record(Donation donation, DonationRequest request, String fromStatus, String toStatus, User actor, String note) {
    DonationStatusHistory h = new DonationStatusHistory();
    h.setDonation(donation);
    h.setRequest(request);
    h.setFromStatus(fromStatus);
    h.setToStatus(toStatus);
    h.setChangedBy(actor);
    h.setNote(note);
    historyRepo.save(h);
  }
}
