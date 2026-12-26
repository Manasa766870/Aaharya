CREATE TABLE donation_requests (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  donation_id BIGINT NOT NULL,
  recipient_id BIGINT NOT NULL,
  quantity DECIMAL(12,2) NOT NULL CHECK(quantity > 0),
  status VARCHAR(30) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_request_donation FOREIGN KEY(donation_id) REFERENCES food_donations(id),
  CONSTRAINT fk_request_recipient FOREIGN KEY(recipient_id) REFERENCES users(id),
  INDEX idx_request_status(status)
);