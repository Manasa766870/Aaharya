package com.aaharya.config;

import com.aaharya.entity.User;
import com.aaharya.entity.UserRole;
import com.aaharya.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class BootstrapAdminRunner implements CommandLineRunner {
  private final UserRepository users;
  private final PasswordEncoder encoder;

  @Value("${app.bootstrap-admin.email:}")
  private String adminEmail;

  @Value("${app.bootstrap-admin.password:}")
  private String adminPassword;

  public BootstrapAdminRunner(UserRepository users, PasswordEncoder encoder) {
    this.users = users;
    this.encoder = encoder;
  }

  @Override
  public void run(String... args) {
    if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.length() < 8) {
      return;
    }
    String normalized = adminEmail.trim().toLowerCase();
    if (users.existsByEmail(normalized)) return;
    User admin = new User();
    admin.setName("AAHARYA Administrator");
    admin.setEmail(normalized);
    admin.setPasswordHash(encoder.encode(adminPassword));
    admin.setRole(UserRole.ADMIN);
    admin.setOrganizationName("AAHARYA Platform");
    admin.setVerified(true);
    admin.setActive(true);
    users.save(admin);
  }
}
