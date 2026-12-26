package com.aaharya.mapper;

import com.aaharya.dto.response.ApiDtos.RequestView;
import com.aaharya.dto.response.ApiDtos.AssignmentView;
import com.aaharya.entity.Donation;
import com.aaharya.entity.DonationRequest;
import com.aaharya.entity.User;
import com.aaharya.entity.VolunteerAssignment;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class DtoMapperTest {
  @Test
  void exposesOnlyTheCodeForTheCurrentDeliveryStage() {
    DonationRequest request = mock(DonationRequest.class);
    Donation donation = mock(Donation.class);
    User donor = mock(User.class);
    User recipient = mock(User.class);
    VolunteerAssignment assignment = mock(VolunteerAssignment.class);
    when(request.getDonation()).thenReturn(donation);
    when(request.getRecipient()).thenReturn(recipient);
    when(donation.getDonor()).thenReturn(donor);
    when(donation.getUnit()).thenReturn("kg");
    when(request.getQuantity()).thenReturn(BigDecimal.ONE);
    when(donor.getOrganizationName()).thenReturn("Donor organization");
    when(donor.getName()).thenReturn("Donor");
    when(recipient.getOrganizationName()).thenReturn("Recipient organization");
    when(recipient.getName()).thenReturn("Recipient");
    when(assignment.getStatus()).thenReturn("ASSIGNED");
    RequestView beforePickup = DtoMapper.toRequestView(request, assignment, "123456", null);
    assertEquals("123456", beforePickup.pickupOtp());
    assertNull(beforePickup.deliveryOtp());

    when(assignment.getStatus()).thenReturn("PICKED_UP");
    RequestView afterPickup = DtoMapper.toRequestView(request, assignment, null, "654321");
    assertNull(afterPickup.pickupOtp());
    assertEquals("654321", afterPickup.deliveryOtp());
  }

  @Test
  void includesDonationImageInVolunteerAssignmentView() {
    VolunteerAssignment assignment = mock(VolunteerAssignment.class);
    Donation donation = mock(Donation.class);
    DonationRequest request = mock(DonationRequest.class);
    User donor = mock(User.class);
    User recipient = mock(User.class);
    when(assignment.getDonation()).thenReturn(donation);
    when(assignment.getRequest()).thenReturn(request);
    when(donation.getDonor()).thenReturn(donor);
    when(request.getRecipient()).thenReturn(recipient);
    when(donation.getImageUrl()).thenReturn("https://example.test/food.jpg");
    when(donor.getName()).thenReturn("Donor");
    when(recipient.getName()).thenReturn("Recipient");

    AssignmentView view = DtoMapper.toAssignmentView(assignment, false, false, false);

    assertEquals("https://example.test/food.jpg", view.imageUrl());
  }
}
