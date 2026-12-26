package com.aaharya.service;

import com.aaharya.entity.User;
import com.aaharya.exception.ApiException;
import com.aaharya.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Service
public class CurrentUserService {
  private final UserRepository users;

  public CurrentUserService(UserRepository users) {
    this.users = users;
  }

  public User require(Authentication auth) {
    if (auth == null || auth.getName() == null) {
      throw ApiException.unauthorized("Authentication required");
    }
    return users.findByEmail(auth.getName().toLowerCase())
        .orElseThrow(() -> ApiException.unauthorized("User account not found"));
  }
}
