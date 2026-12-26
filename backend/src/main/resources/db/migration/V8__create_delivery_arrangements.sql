CREATE TABLE delivery_arrangements (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  request_id BIGINT NOT NULL UNIQUE,
  method VARCHAR(40) NOT NULL,
  status VARCHAR(40) NOT NULL,
  representative_name VARCHAR(120) NULL,
  instructions VARCHAR(500) NULL,
  estimated_arrival TIMESTAMP NULL,
  pickup_otp_hash VARCHAR(100) NULL,
  pickup_otp_expires_at TIMESTAMP NULL,
  confirmed_at TIMESTAMP NULL,
  delivered_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_arrangement_request FOREIGN KEY (request_id) REFERENCES donation_requests(id),
  INDEX idx_arrangement_status (status),
  INDEX idx_arrangement_method (method)
);

ALTER TABLE volunteer_assignments
  ADD COLUMN volunteer_decline_count INT NOT NULL DEFAULT 0;

INSERT IGNORE INTO platform_settings (setting_key, setting_value, description) VALUES
  ('delivery_otp_validity_minutes', '60', 'Validity period for self-pickup confirmation codes'),
  ('max_volunteer_declines', '3', 'Volunteer releases allowed before offering alternative delivery'),
  ('volunteer_assignment_timeout_minutes', '30', 'Minutes before an unclaimed delivery moves to alternative arrangements');
