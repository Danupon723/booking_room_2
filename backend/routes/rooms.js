// /api/rooms — ห้องพัก: ดู/ค้นห้องว่าง (ทุกคน), เพิ่ม แก้ไข ลบ (admin, UC-04)
const router = require('express').Router();
const { query } = require('../db');
const { ok, error, isDate, today, OVERLAP_SQL } = require('../helpers');
const { allow } = require('../auth');

const SELECT = `SELECT r.*, rt.name AS room_type_name, rt.price_per_night, rt.capacity
  FROM rooms r JOIN room_types rt ON rt.id = r.room_type_id`;

function validate(b) {
  if (!b.room_number || String(b.room_number).length > 10) return 'กรอกเลขห้อง (ไม่เกิน 10 ตัว)';
  if (!Number.isInteger(Number(b.room_type_id)) || Number(b.room_type_id) < 1) return 'เลือกประเภทห้อง';
  if (b.floor !== undefined && b.floor !== null && b.floor !== '' && !Number.isInteger(Number(b.floor))) {
    return 'ชั้นต้องเป็นจำนวนเต็ม';
  }
  return '';
}

// GET /api/rooms  รายการห้อง
// ตัวกรอง: ?status=available  ?room_type_id=1
//   ?check_in=2026-10-26&check_out=2026-10-28  → เฉพาะห้องที่จองได้ในช่วงนั้น (ใช้ใน dropdown "เลือกห้องพัก")
router.get('/', async (req, res) => {
  const { status, room_type_id, check_in, check_out } = req.query;
  const where = [];
  const values = [];
  if (status) { where.push('r.status = ?'); values.push(status); }
  if (room_type_id) { where.push('r.room_type_id = ?'); values.push(room_type_id); }
  if (check_in || check_out) {
    if (!isDate(check_in) || !isDate(check_out) || check_out <= check_in) {
      return error(res, 400, 'ช่วงวันที่ไม่ถูกต้อง');
    }
    where.push("r.status <> 'maintenance'");
    where.push(`NOT EXISTS (SELECT 1 FROM bookings b WHERE b.room_id = r.id AND ${OVERLAP_SQL})`);
    values.push(check_out, check_in);
  }
  const sql = SELECT + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY r.room_number';
  ok(res, await query(sql, values));
});

// GET /api/rooms/:id
router.get('/:id', async (req, res) => {
  const rows = await query(SELECT + ' WHERE r.id = ?', [req.params.id]);
  if (rows.length === 0) return error(res, 404, 'ไม่พบห้อง');
  ok(res, rows[0]);
});

// POST /api/rooms  เพิ่มห้อง  body: room_number, room_type_id, floor  (admin)
// เลขห้องซ้ำ → 400 (จับด้วย UNIQUE ในฐานข้อมูล ไม่เกิดปัญหากดพร้อมกัน)
router.post('/', allow('admin'), async (req, res) => {
  const message = validate(req.body);
  if (message) return error(res, 400, message);

  const { room_number, room_type_id, floor } = req.body;
  const result = await query('INSERT INTO rooms (room_number, room_type_id, floor) VALUES (?, ?, ?)', [
    String(room_number).trim(), room_type_id, floor === '' ? null : (floor ?? null),
  ]);
  ok(res, { id: result.insertId }, 'เพิ่มห้องสำเร็จ');
});

// PUT /api/rooms/:id  แก้ไขห้อง  body: room_number, room_type_id, floor  (admin)
router.put('/:id', allow('admin'), async (req, res) => {
  const message = validate(req.body);
  if (message) return error(res, 400, message);

  const { room_number, room_type_id, floor } = req.body;
  const result = await query('UPDATE rooms SET room_number = ?, room_type_id = ?, floor = ? WHERE id = ?', [
    String(room_number).trim(), room_type_id, floor === '' ? null : (floor ?? null), req.params.id,
  ]);
  if (result.affectedRows === 0) return error(res, 404, 'ไม่พบห้อง');
  ok(res, null, 'แก้ไขห้องแล้ว');
});

// PUT /api/rooms/:id/status  เปิด/ปิดซ่อม  body: status = available | maintenance  (admin)
// สถานะ occupied เปลี่ยนโดยการ Check in / Check out เท่านั้น
router.put('/:id/status', allow('admin'), async (req, res) => {
  const { status } = req.body;
  if (!['available', 'maintenance'].includes(status)) return error(res, 400, 'สถานะต้องเป็น available หรือ maintenance');

  const rooms = await query('SELECT * FROM rooms WHERE id = ?', [req.params.id]);
  if (rooms.length === 0) return error(res, 404, 'ไม่พบห้อง');
  if (rooms[0].status === 'occupied') return error(res, 400, 'ห้องมีผู้เข้าพักอยู่ ต้อง Check out ก่อน');

  if (status === 'maintenance') {
    const pending = await query(
      "SELECT id FROM bookings WHERE room_id = ? AND status = 'booked' AND check_out_date > ? LIMIT 1",
      [req.params.id, today()],
    );
    if (pending.length > 0) return error(res, 400, 'ห้องนี้ยังมีการจองล่วงหน้า ปิดซ่อมไม่ได้');
  }
  await query('UPDATE rooms SET status = ? WHERE id = ?', [status, req.params.id]);
  ok(res, null, 'เปลี่ยนสถานะห้องแล้ว');
});

// DELETE /api/rooms/:id  (admin) ห้องที่เคยมีการจองลบไม่ได้ (FK RESTRICT)
router.delete('/:id', allow('admin'), async (req, res) => {
  const result = await query('DELETE FROM rooms WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return error(res, 404, 'ไม่พบห้อง');
  ok(res, null, 'ลบห้องแล้ว');
});

module.exports = router;
