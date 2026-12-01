-- Schema for the Housekeeping Management System (MySQL 8). Applied via migrations only.
CREATE TABLE users (
  id CHAR(36) NOT NULL PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('housekeeper','supervisor','reception') NOT NULL,
  floors VARCHAR(20) NOT NULL,
  on_shift BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE rooms (
  id CHAR(36) NOT NULL PRIMARY KEY,
  room_number VARCHAR(8) NOT NULL UNIQUE,
  floor TINYINT NOT NULL,
  tier ENUM('standard','deluxe','suite') NOT NULL,
  status ENUM('occupied','dirty','in_progress','clean','maintenance') NOT NULL,
  assignee_id CHAR(36) NULL,
  priority BOOLEAN NOT NULL DEFAULT FALSE,
  checkout_at DATETIME NULL,
  FOREIGN KEY (assignee_id) REFERENCES users(id),
  INDEX idx_rooms_status_assignee (status, assignee_id)
);

CREATE TABLE faults (
  id CHAR(36) NOT NULL PRIMARY KEY,
  room_id CHAR(36) NOT NULL,
  reporter_id CHAR(36) NOT NULL,
  description VARCHAR(500) NOT NULL,
  photo_path VARCHAR(255) NULL,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id),
  FOREIGN KEY (reporter_id) REFERENCES users(id)
);

CREATE TABLE turnarounds (
  id CHAR(36) NOT NULL PRIMARY KEY,
  room_id CHAR(36) NOT NULL,
  duration_ms INT NOT NULL,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id)
);

CREATE TABLE audit_logs (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  room_id CHAR(36) NULL,
  action VARCHAR(32) NOT NULL,
  from_state VARCHAR(16) NULL,
  to_state VARCHAR(16) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_audit_created (created_at)
);

CREATE TABLE notifications (
  id CHAR(36) NOT NULL PRIMARY KEY,
  target_role ENUM('housekeeper','supervisor','reception') NOT NULL,
  message VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
