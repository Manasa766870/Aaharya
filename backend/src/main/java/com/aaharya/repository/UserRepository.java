package com.aaharya.repository;

import com.aaharya.entity.User;
import com.aaharya.entity.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
  Optional<User> findByEmail(String email);
  boolean existsByEmail(String email);
  List<User> findByRoleOrderByCreatedAtDesc(UserRole role);
  List<User> findByRoleAndVerifiedFalseOrderByCreatedAtDesc(UserRole role);
  long countByRole(UserRole role);
  long countByRoleAndActiveTrue(UserRole role);
  long countByVerifiedFalseAndRoleIn(List<UserRole> roles);
}
