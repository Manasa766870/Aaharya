ALTER TABLE volunteer_assignments
  ADD COLUMN pickup_otp_expires_at TIMESTAMP NULL,
  ADD COLUMN delivery_otp_expires_at TIMESTAMP NULL;
