ALTER TABLE volunteer_profiles
  ADD COLUMN max_delivery_distance_km DECIMAL(6,2) NULL AFTER vehicle_type,
  ADD COLUMN max_carrying_capacity_kg DECIMAL(8,2) NULL AFTER max_delivery_distance_km,
  ADD COLUMN emergency_contact VARCHAR(120) NULL AFTER max_carrying_capacity_kg,
  ADD COLUMN available_days VARCHAR(255) NULL AFTER emergency_contact,
  ADD COLUMN available_times VARCHAR(255) NULL AFTER available_days,
  ADD COLUMN profile_photo_url VARCHAR(500) NULL AFTER available_times,
  ADD COLUMN last_availability_update TIMESTAMP NULL AFTER availability_status;

CREATE TABLE volunteer_assignment_attempts (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  assignment_id BIGINT NOT NULL,
  volunteer_id BIGINT NOT NULL,
  outcome VARCHAR(30) NOT NULL,
  reason VARCHAR(500) NULL,
  offered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  responded_at TIMESTAMP NULL,
  CONSTRAINT fk_attempt_assignment FOREIGN KEY (assignment_id) REFERENCES volunteer_assignments(id),
  CONSTRAINT fk_attempt_volunteer FOREIGN KEY (volunteer_id) REFERENCES users(id),
  UNIQUE KEY uq_assignment_volunteer_attempt (assignment_id, volunteer_id),
  INDEX idx_attempt_assignment (assignment_id),
  INDEX idx_attempt_volunteer (volunteer_id)
);

CREATE TABLE delivery_location_updates (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  assignment_id BIGINT NOT NULL,
  volunteer_id BIGINT NOT NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  accuracy_meters DECIMAL(8,2) NULL,
  recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_location_assignment FOREIGN KEY (assignment_id) REFERENCES volunteer_assignments(id),
  CONSTRAINT fk_location_volunteer FOREIGN KEY (volunteer_id) REFERENCES users(id),
  INDEX idx_location_assignment_recorded (assignment_id, recorded_at)
);

CREATE TABLE delivery_incidents (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  assignment_id BIGINT NULL,
  reporter_id BIGINT NOT NULL,
  incident_type VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_incident_assignment FOREIGN KEY (assignment_id) REFERENCES volunteer_assignments(id),
  CONSTRAINT fk_incident_reporter FOREIGN KEY (reporter_id) REFERENCES users(id),
  INDEX idx_incident_status (status)
);
