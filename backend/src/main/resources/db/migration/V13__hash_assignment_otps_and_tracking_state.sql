ALTER TABLE volunteer_assignments
  MODIFY COLUMN pickup_otp VARCHAR(100) NULL,
  MODIFY COLUMN delivery_otp VARCHAR(100) NULL,
  ADD COLUMN pickup_otp_hash VARCHAR(100) NULL AFTER pickup_otp,
  ADD COLUMN delivery_otp_hash VARCHAR(100) NULL AFTER delivery_otp,
  ADD COLUMN tracking_active BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN tracking_started_at TIMESTAMP NULL,
  ADD COLUMN tracking_stopped_at TIMESTAMP NULL;
