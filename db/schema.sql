CREATE DATABASE IF NOT EXISTS smart_parking_db;
USE smart_parking_db;

CREATE TABLE IF NOT EXISTS admins (
  admin_id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS parking_slots (
  slot_id INT PRIMARY KEY AUTO_INCREMENT,
  is_occupied BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS parking_records (
  record_id INT PRIMARY KEY AUTO_INCREMENT,
  mobile_number VARCHAR(15) NOT NULL,
  vehicle_number VARCHAR(20) NOT NULL UNIQUE,
  slot_id INT NOT NULL UNIQUE,
  entry_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  rate_per_hour DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_record_slot
    FOREIGN KEY (slot_id) REFERENCES parking_slots(slot_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS parking_history (
  history_id INT PRIMARY KEY AUTO_INCREMENT,
  mobile_number VARCHAR(15) NOT NULL,
  vehicle_number VARCHAR(20) NOT NULL,
  slot_id INT NOT NULL,
  entry_time DATETIME NOT NULL,
  exit_time DATETIME NOT NULL,
  parked_hours INT NOT NULL,
  rate_per_hour DECIMAL(10, 2) NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  payment_mode VARCHAR(20) NOT NULL DEFAULT 'Cash',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_records_vehicle ON parking_records(vehicle_number);
CREATE INDEX idx_records_mobile ON parking_records(mobile_number);
CREATE INDEX idx_history_vehicle ON parking_history(vehicle_number);
CREATE INDEX idx_history_exit_time ON parking_history(exit_time);
