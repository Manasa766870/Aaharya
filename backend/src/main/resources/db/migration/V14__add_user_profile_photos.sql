ALTER TABLE users
  ADD COLUMN profile_photo_url MEDIUMTEXT NULL AFTER address;

UPDATE users u
JOIN volunteer_profiles vp ON vp.user_id = u.id
SET u.profile_photo_url = vp.profile_photo_url
WHERE vp.profile_photo_url IS NOT NULL
  AND vp.profile_photo_url <> '';
