-- ฐานข้อมูลระบบจองห้องพัก 4 ตาราง (ตาม Data Dictionary)
-- อ่านจากบนลงล่าง: ตารางลูกอ้างถึงตารางแม่ด้วย FOREIGN KEY

-- 1) ผู้ใช้ทุกคน แยกด้วย role: user | staff | admin
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2) ประเภทห้องและราคา (บาทต่อคืน)
CREATE TABLE IF NOT EXISTS room_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  price_per_night DECIMAL(10,2) NOT NULL,
  capacity SMALLINT NOT NULL DEFAULT 2
);

-- 3) ห้องพักแต่ละห้อง  status: available | occupied | maintenance
CREATE TABLE IF NOT EXISTS rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_number VARCHAR(10) NOT NULL UNIQUE,
  room_type_id INT NOT NULL,
  floor SMALLINT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'available',
  INDEX idx_rooms_room_type_id (room_type_id),
  FOREIGN KEY (room_type_id) REFERENCES room_types(id) ON DELETE RESTRICT
);

-- 4) การจอง และ Check in / Check out
--    status: booked | checked_in | checked_out | cancelled
--    user_id = ผู้ทำรายการจอง, staff_id = พนักงานที่ทำ Check in / out
CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  room_id INT NOT NULL,
  guest_name VARCHAR(120) NOT NULL,
  guest_phone VARCHAR(20) NOT NULL,
  check_in_date DATE NOT NULL,
  check_out_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'booked',
  checked_in_at DATETIME NULL,
  checked_out_at DATETIME NULL,
  staff_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_bookings_user_id (user_id),
  INDEX idx_bookings_staff_id (staff_id),
  INDEX idx_bookings_room_id_check_in_date_check_out_date (room_id, check_in_date, check_out_date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE RESTRICT,
  FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE RESTRICT
);
