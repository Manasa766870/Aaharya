package com.aaharya.controller;

import com.aaharya.entity.User;
import com.aaharya.entity.UserRole;
import com.aaharya.repository.DonorProfileRepository;
import com.aaharya.repository.NotificationRepository;
import com.aaharya.repository.RecipientProfileRepository;
import com.aaharya.repository.UserRepository;
import com.aaharya.repository.VolunteerProfileRepository;
import com.aaharya.service.CurrentUserService;
import java.util.Optional;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.security.core.Authentication;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class UserControllerProfilePhotoTest {
  @ParameterizedTest
  @EnumSource(value = UserRole.class, names = {"DONOR", "RECIPIENT", "VOLUNTEER", "ADMIN"})
  void savesPhotoForEverySelfServiceRole(UserRole role) {
    User user = new User();
    user.setRole(role);
    user.setName("Member");
    Authentication authentication = mock(Authentication.class);
    UserRepository users = mock(UserRepository.class);
    DonorProfileRepository donorProfiles = mock(DonorProfileRepository.class);
    RecipientProfileRepository recipientProfiles = mock(RecipientProfileRepository.class);
    VolunteerProfileRepository volunteerProfiles = mock(VolunteerProfileRepository.class);
    CurrentUserService currentUser = mock(CurrentUserService.class);
    when(currentUser.require(authentication)).thenReturn(user);
    when(donorProfiles.findByUser(user)).thenReturn(Optional.empty());
    when(recipientProfiles.findByUser(user)).thenReturn(Optional.empty());
    when(volunteerProfiles.findByUser(user)).thenReturn(Optional.empty());

    UserController controller = new UserController(
        users,
        donorProfiles,
        recipientProfiles,
        volunteerProfiles,
        mock(NotificationRepository.class),
        currentUser
    );
    String photo = "data:image/jpeg;base64,compressed-image";
    UserController.UpdateProfileRequest request = new UserController.UpdateProfileRequest(
        null, null, null, null, null, null, null, null, null,
        null, null, null, null, null, null, null, null, photo, null, null
    );

    controller.updateProfile(authentication, request);

    assertEquals(photo, user.getProfilePhotoUrl());
  }
}
