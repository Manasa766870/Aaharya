package com.aaharya.repository;

import com.aaharya.entity.RecipientProfile;
import com.aaharya.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RecipientProfileRepository extends JpaRepository<RecipientProfile, Long> {
  Optional<RecipientProfile> findByUser(User user);
  List<RecipientProfile> findByCityIgnoreCase(String city);
}
