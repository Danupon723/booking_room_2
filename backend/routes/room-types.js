// /api/room-types — ประเภทห้องและราคา (ดูได้ทุกคน / แก้ไขได้เฉพาะ admin)
const router = require('express').Router();
const { query } = require('../db');
const { ok, error } = require('../helpers');
const { allow } = require('../auth');

function validate(b) {
  if (!b.name || b.name.length > 80) return 'กรอกชื่อประเภทห้อง (ไม่เกิน 80 ตัว)';
  const price = Number(b.price_per_night);
  if (b.price_per_night === undefined || b.price_per_night === '' || !(price > 0) || price >= 100000000) {
    return 'ราคาต่อคืนต้องมากกว่า 0';
  }
  if (b.capacity !== undefined && (!Number.isInteger(Number(b.capacity)) || Number(b.capacity) < 1 || Number(b.capacity) > 100)) {
    return 'จำนวนผู้เข้าพักต้องเป็นจำนวนเต็ม 1-100';
  }
  return '';
}

// GET /api/room-types
router.get('/', async (req, res) => {
  ok(res, await query('SELECT * FROM room_types ORDER BY id'));
});

// GET /api/room-types/:id
router.get('/:id', async (req, res) => {
  const rows = await query('SELECT * FROM room_types WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return error(res, 404, 'ไม่พบประเภทห้อง');
  ok(res, rows[0]);
});

// POST /api/room-types  body: name, price_per_night, capacity  (admin)
router.post('/', allow('admin'), async (req, res) => {
  const message = validate(req.body);
  if (message) return error(res, 400, message);

  const { name, price_per_night, capacity = 2 } = req.body;
  const result = await query('INSERT INTO room_types (name, price_per_night, capacity) VALUES (?, ?, ?)', [
    name, price_per_night, capacity,
  ]);
  ok(res, { id: result.insertId }, 'เพิ่มประเภทห้องแล้ว');
});

// PUT /api/room-types/:id  (admin)
router.put('/:id', allow('admin'), async (req, res) => {
  const message = validate(req.body);
  if (message) return error(res, 400, message);

  const { name, price_per_night, capacity = 2 } = req.body;
  const result = await query('UPDATE room_types SET name = ?, price_per_night = ?, capacity = ? WHERE id = ?', [
    name, price_per_night, capacity, req.params.id,
  ]);
  if (result.affectedRows === 0) return error(res, 404, 'ไม่พบประเภทห้อง');
  ok(res, null, 'แก้ไขประเภทห้องแล้ว');
});

// DELETE /api/room-types/:id  (admin) ถ้ามีห้องใช้ประเภทนี้อยู่จะลบไม่ได้
router.delete('/:id', allow('admin'), async (req, res) => {
  const result = await query('DELETE FROM room_types WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return error(res, 404, 'ไม่พบประเภทห้อง');
  ok(res, null, 'ลบประเภทห้องแล้ว');
});

module.exports = router;
