
ALTER TABLE food_donations
  ADD COLUMN estimated_servings INT NULL,
  ADD COLUMN dietary_information VARCHAR(255) NULL,
  ADD COLUMN additional_instructions VARCHAR(500) NULL,
  ADD COLUMN pickup_latitude DECIMAL(10,7) NULL,
  ADD COLUMN pickup_longitude DECIMAL(10,7) NULL,
  ADD CONSTRAINT chk_donation_coordinates_pair
    CHECK (
      (pickup_latitude IS NULL AND pickup_longitude IS NULL)
      OR (pickup_latitude IS NOT NULL AND pickup_longitude IS NOT NULL)
    ),
  ADD CONSTRAINT chk_donation_latitude
    CHECK (pickup_latitude IS NULL OR pickup_latitude BETWEEN -90 AND 90),
  ADD CONSTRAINT chk_donation_longitude
    CHECK (pickup_longitude IS NULL OR pickup_longitude BETWEEN -180 AND 180);
