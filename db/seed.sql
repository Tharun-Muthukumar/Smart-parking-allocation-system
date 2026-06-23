USE smart_parking_db;

INSERT INTO admins (username, password)
SELECT 'admin', 'admin123'
WHERE NOT EXISTS (
  SELECT 1 FROM admins WHERE username = 'admin'
);

INSERT INTO parking_slots (slot_id, is_occupied) VALUES
  (1, FALSE),
  (2, FALSE),
  (3, FALSE),
  (4, FALSE),
  (5, FALSE),
  (6, FALSE),
  (7, FALSE),
  (8, FALSE),
  (9, FALSE),
  (10, FALSE),
  (11, FALSE),
  (12, FALSE),
  (13, FALSE),
  (14, FALSE),
  (15, FALSE),
  (16, FALSE),
  (17, FALSE),
  (18, FALSE),
  (19, FALSE),
  (20, FALSE)
ON DUPLICATE KEY UPDATE
  is_occupied = VALUES(is_occupied);

