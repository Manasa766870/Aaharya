package com.aaharya.repository;

import com.aaharya.entity.DonorProfile;
import com.aaharya.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface DonorProfileRepository extends JpaRepository<DonorProfile, Long> {
  Optional<DonorProfile> findByUser(User user);
}
