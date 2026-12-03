-- ฐานข้อมูลระบบจองห้องพัก (SQLite)
-- ใช้งาน: sqlite3 hotel.db < hotel.sql
-- บัญชีทดสอบ (dev เท่านั้น): admin@hotel.test / admin1234, staff@hotel.test / staff1234, guest@hotel.test / guest1234

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin', 'staff', 'guest'))
);

CREATE TABLE IF NOT EXISTS rooms (
  id     INTEGER PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,
  type   TEXT NOT NULL,
  price  INTEGER NOT NULL CHECK (price >= 0),
  status TEXT NOT NULL DEFAULT 'ว่าง' CHECK (status IN ('ว่าง', 'ปิดปรับปรุง'))
);

CREATE TABLE IF NOT EXISTS bookings (
  id         INTEGER PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  room_id    INTEGER NOT NULL REFERENCES rooms(id),
  check_in   TEXT NOT NULL,
  check_out  TEXT NOT NULL CHECK (check_out > check_in),
  status     TEXT NOT NULL DEFAULT 'ยืนยันแล้ว'
             CHECK (status IN ('ยืนยันแล้ว', 'เช็คอินแล้ว', 'เสร็จสิ้น', 'ยกเลิกแล้ว')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS bookings_room_dates ON bookings (room_id, check_in, check_out);
CREATE INDEX IF NOT EXISTS bookings_user ON bookings (user_id);

-- ข้อมูลตั้งต้น
BEGIN;

INSERT INTO users (id, name, email, password_hash, role) VALUES
  (1, 'ผู้ดูแลระบบ', 'admin@hotel.test', 'a9ebbba2032c6e6a3c92588cf3fdc416:0ad0fe395ff34cf48fbc03c1db35d0be019add6c0fb7e45dbae95a38929bd3c265cb4b26aa46073a836fb0d16a30fc120bf72ccabbfee6de78b5376f7d17a9d0', 'admin'),
  (2, 'พนักงานต้อนรับ', 'staff@hotel.test', 'a7b6d795268b532971f57777cebaf258:a9c675938ad44dbb3fc5786a57618733f45388a24e3a386c53cf498852dfdbf9bb73994f20587c16546097fc4eec0164e2a72ca63b6697b5600d5de7a493d271', 'staff'),
  (3, 'สมชาย ใจดี', 'guest@hotel.test', 'c53e259e58f5da2330e751e1128e0ec8:c327668ca0d90a3df14c25d25cc1465305d0e7305ef1bd75fade22e943dc94458ece528d60ce55263fddb4d85d53833eb3f2480f297541c43e700683affff7f8', 'guest');

INSERT INTO rooms (id, number, type, price, status) VALUES
  (1, '101', 'Standard', 1200, 'ว่าง'),
  (2, '102', 'Standard', 1200, 'ว่าง'),
  (3, '201', 'Deluxe', 2200, 'ว่าง'),
  (4, '202', 'Deluxe', 2200, 'ว่าง'),
  (5, '301', 'Suite', 4500, 'ว่าง'),
  (6, '302', 'Suite', 4500, 'ปิดปรับปรุง');

INSERT INTO bookings (user_id, room_id, check_in, check_out, status) VALUES
  (3, 1, '2026-12-10', '2026-12-12', 'ยืนยันแล้ว'),
  (3, 3, '2026-12-20', '2026-12-23', 'ยืนยันแล้ว'),
  (3, 5, '2026-11-01', '2026-11-03', 'เสร็จสิ้น'),
  (3, 2, '2026-11-15', '2026-11-16', 'ยกเลิกแล้ว');

COMMIT;
