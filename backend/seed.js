// สร้างตารางจาก schema.sql และใส่ข้อมูลตัวอย่าง (รันซ้ำได้ ไม่ลบข้อมูลเดิม)
const fs = require('node:fs');
const bcrypt = require('bcryptjs');
const { query } = require('./db');

async function seed() {
  // 1) สร้างตาราง: แยกคำสั่งด้วย ; แล้วรันทีละคำสั่ง
  const sql = fs.readFileSync(__dirname + '/schema.sql', 'utf8');
  for (const command of sql.split(';')) {
    if (command.replace(/--.*$/gm, '').trim()) await query(command);
  }

  // 2) ผู้ใช้ตัวอย่าง
  const users = [
    ['ผู้ดูแลระบบ', 'admin@example.com', 'admin1234', 'admin'],
    ['พนักงาน ต้อนรับ', 'staff@example.com', 'staff1234', 'staff'],
    ['สมชาย ใจดี', 'user@example.com', 'user12345', 'user'],
  ];
  for (const [name, email, password, role] of users) {
    const hash = await bcrypt.hash(password, 10);
    await query('INSERT IGNORE INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)', [
      name, email, hash, role,
    ]);
  }

  // 3) ประเภทห้องและห้อง (ใส่เฉพาะตอนยังไม่มีประเภทห้อง)
  const types = await query('SELECT id FROM room_types');
  if (types.length === 0) {
    const std = await query('INSERT INTO room_types (name, price_per_night, capacity) VALUES (?, ?, ?)', ['Standard', 800, 2]);
    const dlx = await query('INSERT INTO room_types (name, price_per_night, capacity) VALUES (?, ?, ?)', ['Deluxe', 1500, 3]);
    const rooms = [
      ['101', std.insertId, 1], ['102', std.insertId, 1], ['103', std.insertId, 1],
      ['201', dlx.insertId, 2], ['202', dlx.insertId, 2],
    ];
    for (const [number, typeId, floor] of rooms) {
      await query('INSERT INTO rooms (room_number, room_type_id, floor) VALUES (?, ?, ?)', [number, typeId, floor]);
    }
  }
  console.log('seed เสร็จแล้ว');
  process.exit(0);
}

seed().catch((err) => {
  console.error('seed ไม่สำเร็จ:', err.message);
  process.exit(1);
});
