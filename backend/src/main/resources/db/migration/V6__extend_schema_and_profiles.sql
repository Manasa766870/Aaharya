-- Extend users with contact info
ALTER TABLE users ADD COLUMN phone VARCHAR(30) NULL;
ALTER TABLE users ADD COLUMN city VARCHAR(100) NULL;
ALTER TABLE users ADD COLUMN address VARCHAR(255) NULL;
ALTER TABLE users ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- Role-specific profile tables
CREATE TABLE donor_profiles (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL UNIQUE,
  business_name VARCHAR(180) NOT NULL,
  business_type VARCHAR(80) NOT NULL,
  fssai_number VARCHAR(60) NULL,
  contact_person VARCHAR(120) NULL,
  phone VARCHAR(30) NULL,
  address VARCHAR(255) NULL,
  city VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_donor_profile_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE recipient_profiles (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL UNIQUE,
  organization_name VARCHAR(180) NOT NULL,
  organization_type VARCHAR(80) NOT NULL,
  registration_number VARCHAR(80) NULL,
  capacity_meals INT NULL,
  dietary_preferences VARCHAR(255) NULL,
  phone VARCHAR(30) NULL,
  address VARCHAR(255) NULL,
  city VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_recipient_profile_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE volunteer_profiles (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL UNIQUE,
  phone VARCHAR(30) NULL,
  service_area VARCHAR(160) NULL,
  city VARCHAR(100) NULL,
  vehicle_type VARCHAR(60) NULL,
  availability_status VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_volunteer_profile_user FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Extend food_donations with food safety & logistics fields
ALTER TABLE food_donations ADD COLUMN city VARCHAR(100) NULL;
ALTER TABLE food_donations ADD COLUMN prepared_at TIMESTAMP NULL;
ALTER TABLE food_donations ADD COLUMN expires_at TIMESTAMP NULL;
ALTER TABLE food_donations ADD COLUMN storage_conditions VARCHAR(180) NULL;
ALTER TABLE food_donations ADD COLUMN allergens VARCHAR(255) NULL;
ALTER TABLE food_donations ADD COLUMN pickup_window_start TIMESTAMP NULL;
ALTER TABLE food_donations ADD COLUMN pickup_window_end TIMESTAMP NULL;
ALTER TABLE food_donations ADD COLUMN image_url VARCHAR(500) NULL;
ALTER TABLE food_donations ADD COLUMN safety_declared BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE food_donations ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

CREATE INDEX idx_donation_category ON food_donations(category);
CREATE INDEX idx_donation_city ON food_donations(city);

-- Extend donation_requests with lifecycle fields
ALTER TABLE donation_requests ADD COLUMN notes VARCHAR(500) NULL;
ALTER TABLE donation_requests ADD COLUMN rejection_reason VARCHAR(500) NULL;
ALTER TABLE donation_requests ADD COLUMN received_confirmed_at TIMESTAMP NULL;
ALTER TABLE donation_requests ADD COLUMN inspection_notes VARCHAR(500) NULL;
ALTER TABLE donation_requests ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

CREATE INDEX idx_request_donation ON donation_requests(donation_id);
CREATE INDEX idx_request_recipient ON donation_requests(recipient_id);

-- Donation status history timeline
CREATE TABLE donation_status_history (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  donation_id BIGINT NOT NULL,
  request_id BIGINT NULL,
  from_status VARCHAR(30) NULL,
  to_status VARCHAR(30) NOT NULL,
  changed_by BIGINT NULL,
  note VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_donation FOREIGN KEY (donation_id) REFERENCES food_donations(id),
  CONSTRAINT fk_history_request FOREIGN KEY (request_id) REFERENCES donation_requests(id),
  CONSTRAINT fk_history_user FOREIGN KEY (changed_by) REFERENCES users(id),
  INDEX idx_history_donation (donation_id)
);

-- Reports & complaints
CREATE TABLE reports (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  reporter_id BIGINT NOT NULL,
  donation_id BIGINT NULL,
  reported_user_id BIGINT NULL,
  subject VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
  resolution_note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_report_reporter FOREIGN KEY (reporter_id) REFERENCES users(id),
  CONSTRAINT fk_report_donation FOREIGN KEY (donation_id) REFERENCES food_donations(id),
  CONSTRAINT fk_report_user FOREIGN KEY (reported_user_id) REFERENCES users(id),
  INDEX idx_report_status (status)
);

-- Announcements
CREATE TABLE announcements (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  audience VARCHAR(40) NOT NULL DEFAULT 'ALL',
  created_by BIGINT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_announcement_user FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Audit logs
CREATE TABLE audit_logs (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  actor_id BIGINT NULL,
  actor_email VARCHAR(180) NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NULL,
  entity_id BIGINT NULL,
  details VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id),
  INDEX idx_audit_action (action),
  INDEX idx_audit_created (created_at)
);

-- Verification documents
CREATE TABLE verification_documents (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  document_type VARCHAR(80) NOT NULL,
  document_number VARCHAR(120) NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  reviewer_id BIGINT NULL,
  reviewer_note VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_verdoc_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_verdoc_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(id)
);

-- Platform settings
CREATE TABLE platform_settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  setting_value VARCHAR(500) NOT NULL,
  description VARCHAR(255) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO platform_settings (setting_key, setting_value, description) VALUES
  ('estimated_meals_per_kg', '3', 'Estimated number of meals provided per kg of rescued food'),
  ('require_verification_for_donations', 'false', 'If true, only admin-verified donors can publish donations'),
  ('require_verification_for_requests', 'false', 'If true, only admin-verified recipients can submit requests'),
  ('expiry_warning_hours', '4', 'Hours before collection deadline to flag donation as urgent');
