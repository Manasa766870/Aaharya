ALTER TABLE food_donations
  ADD COLUMN estimated_servings INT NULL AFTER available_quantity,
  ADD COLUMN dietary_information VARCHAR(255) NULL AFTER allergens,
  ADD COLUMN additional_instructions VARCHAR(500) NULL AFTER dietary_information,
  ADD COLUMN pickup_latitude DECIMAL(10,7) NULL AFTER pickup_address,
  ADD COLUMN pickup_longitude DECIMAL(10,7) NULL AFTER pickup_latitude,
  ADD CONSTRAINT chk_donation_coordinates_pair
    CHECK (
      (pickup_latitude IS NULL AND pickup_longitude IS NULL)
      OR (pickup_latitude IS NOT NULL AND pickup_longitude IS NOT NULL)
    ),
  ADD CONSTRAINT chk_donation_latitude
    CHECK (pickup_latitude IS NULL OR pickup_latitude BETWEEN -90 AND 90),
  ADD CONSTRAINT chk_donation_longitude
    CHECK (pickup_longitude IS NULL OR pickup_longitude BETWEEN -180 AND 180);

CREATE INDEX idx_donation_coordinates
  ON food_donations(pickup_latitude, pickup_longitude);
