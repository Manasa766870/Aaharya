package com.aaharya.repository;

import com.aaharya.entity.User;
import com.aaharya.entity.VolunteerProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface VolunteerProfileRepository extends JpaRepository<VolunteerProfile, Long> {
  Optional<VolunteerProfile> findByUser(User user);
}
