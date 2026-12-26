ALTER TABLE users
  ADD COLUMN latitude DECIMAL(10,7) NULL,
  ADD COLUMN longitude DECIMAL(10,7) NULL,
  ADD CONSTRAINT chk_user_coordinates_pair
    CHECK (
      (latitude IS NULL AND longitude IS NULL)
      OR (latitude IS NOT NULL AND longitude IS NOT NULL)
    ),
  ADD CONSTRAINT chk_user_latitude
    CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  ADD CONSTRAINT chk_user_longitude
    CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180);

CREATE INDEX idx_user_coordinates ON users(latitude, longitude);
