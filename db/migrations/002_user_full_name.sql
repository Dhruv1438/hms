-- Staff display names. Existing rows fall back to their username until edited.
ALTER TABLE users ADD COLUMN full_name VARCHAR(100) NULL AFTER username;
UPDATE users SET full_name = username WHERE full_name IS NULL;
ALTER TABLE users MODIFY full_name VARCHAR(100) NOT NULL;
