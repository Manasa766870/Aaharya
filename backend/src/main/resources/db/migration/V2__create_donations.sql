CREATE TABLE food_donations (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  donor_id BIGINT NOT NULL,
  title VARCHAR(180) NOT NULL,
  category VARCHAR(80),
  description TEXT,
  quantity DECIMAL(12,2) NOT NULL CHECK(quantity >= 0),
  unit VARCHAR(40) NOT NULL,
  available_quantity DECIMAL(12,2) NOT NULL CHECK(available_quantity >= 0),
  collection_deadline TIMESTAMP NULL,
  pickup_address VARCHAR(255),
  status VARCHAR(30) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_donation_donor FOREIGN KEY(donor_id) REFERENCES users(id),
  INDEX idx_donation_status(status),
  INDEX idx_donation_deadline(collection_deadline)
);