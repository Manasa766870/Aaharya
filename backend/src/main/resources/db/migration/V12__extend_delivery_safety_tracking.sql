ALTER TABLE volunteer_assignments
  ADD COLUMN offered_at TIMESTAMP NULL AFTER notes,
  ADD COLUMN pickup_attempt_count INT NOT NULL DEFAULT 0,
  ADD COLUMN delivery_attempt_count INT NOT NULL DEFAULT 0,
  ADD COLUMN otp_locked_until TIMESTAMP NULL;

ALTER TABLE volunteer_assignments
  ADD CONSTRAINT chk_assignment_attempts CHECK (pickup_attempt_count >= 0 AND delivery_attempt_count >= 0);
