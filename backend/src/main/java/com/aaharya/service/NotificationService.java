package com.aaharya.service;

import com.aaharya.entity.Notification;
import com.aaharya.entity.User;
import com.aaharya.repository.NotificationRepository;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {
  private final NotificationRepository notifications;

  public NotificationService(NotificationRepository notifications) {
    this.notifications = notifications;
  }

  public void notify(User user, String title, String message, String type, String link) {
    if (user == null) return;
    Notification n = new Notification();
    n.setUser(user);
    n.setTitle(title);
    n.setMessage(message);
    n.setType(type == null ? "INFO" : type);
    n.setLink(link);
    notifications.save(n);
  }
}
