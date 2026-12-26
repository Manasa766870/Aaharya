package com.aaharya.service;

import com.aaharya.entity.AuditLog;
import com.aaharya.entity.User;
import com.aaharya.repository.AuditLogRepository;
import org.springframework.stereotype.Service;

@Service
public class AuditService {
  private final AuditLogRepository auditLogs;

  public AuditService(AuditLogRepository auditLogs) {
    this.auditLogs = auditLogs;
  }

  public void log(User actor, String action, String entityType, Long entityId, String details) {
    AuditLog log = new AuditLog();
    log.setActor(actor);
    log.setActorEmail(actor != null ? actor.getEmail() : "system");
    log.setAction(action);
    log.setEntityType(entityType);
    log.setEntityId(entityId);
    log.setDetails(details);
    auditLogs.save(log);
  }
}
