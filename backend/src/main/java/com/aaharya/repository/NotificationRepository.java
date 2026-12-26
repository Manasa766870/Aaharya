package com.aaharya.repository;

import com.aaharya.entity.Notification;
import com.aaharya.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
  List<Notification> findByUserOrderByCreatedAtDesc(User user);
  long countByUserAndReadFalse(User user);
}
