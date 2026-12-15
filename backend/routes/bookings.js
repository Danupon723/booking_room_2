// /api/bookings — จองห้อง (UC-02), Check in / Check out (UC-03)
const router = require('express').Router();
const { query, transaction } = require('../db');
const { ok, error, today, validateStay, validPhone, OVERLAP_SQL } = require('../helpers');
const { allow } = require('../auth');

// การจองพร้อมห้อง ประเภท ราคา จำนวนคืน และราคารวม
const SELECT = `SELECT b.*, r.room_number, rt.name AS room_type_name, rt.price_per_night,
    DATEDIFF(b.check_out_date, b.check_in_date) AS nights,
    DATEDIFF(b.check_out_date, b.check_in_date) * rt.price_per_night AS total_price,
    u.full_name AS user_name, s.full_name AS staff_name
  FROM bookings b
  JOIN rooms r ON r.id = b.room_id
  JOIN room_types rt ON rt.id = r.room_type_id
  JOIN users u ON u.id = b.user_id
  LEFT JOIN users s ON s.id = b.staff_id`;

const STATUSES = ['booked', 'checked_in', 'checked_out', 'cancelled'];
const isStaff = (user) => user.role === 'staff' || user.role === 'admin';

// GET /api/bookings/mine  ประวัติการจองของฉัน (หน้า "ประวัติการจอง")
router.get('/mine', async (req, res) => {
  ok(res, await query(SELECT + ' WHERE b.user_id = ? ORDER BY b.id DESC', [req.user.id]));
});

// GET /api/bookings  ค้นหาการจองทั้งหมด (staff, admin) ใช้ตอน Check in / Check out
// ตัวกรอง: ?q=ชื่อ/เบอร์/เลขห้อง/เลขการจอง  ?status=booked  ?date=2026-10-26 (วันเข้าพัก)  ?room_id=1
router.get('/', allow('staff', 'admin'), async (req, res) => {
  const { q, status, date, room_id } = req.query;
  const where = [];
  const values = [];
  if (q) {
    where.push('(b.guest_name LIKE ? OR b.guest_phone LIKE ? OR r.room_number LIKE ? OR b.id = ?)');
    values.push('%' + q + '%', '%' + q + '%', '%' + q + '%', Number(q) || 0);
  }
  if (status) {
    if (!STATUSES.includes(status)) return error(res, 400, 'สถานะการจองไม่ถูกต้อง');
    where.push('b.status = ?');
    values.push(status);
  }
  if (date) { where.push('b.check_in_date = ?'); values.push(date); }
  if (room_id) { where.push('b.room_id = ?'); values.push(room_id); }
  const sql = SELECT + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY b.id DESC LIMIT 200';
  ok(res, await query(sql, values));
});

// GET /api/bookings/:id  การจอง 1 รายการ (เจ้าของการจอง หรือ staff/admin)
router.get('/:id', async (req, res) => {
  const rows = await query(SELECT + ' WHERE b.id = ?', [req.params.id]);
  // ไม่ใช่เจ้าของ ตอบ 404 เหมือนไม่มี เพื่อไม่เปิดเผยว่ามีรายการนี้อยู่
  if (rows.length === 0 || (rows[0].user_id !== req.user.id && !isStaff(req.user))) {
    return error(res, 404, 'ไม่พบการจอง');
  }
  ok(res, rows[0]);
});

// POST /api/bookings  จองห้อง  body: room_id, guest_name, guest_phone, check_in_date, check_out_date
// ล็อกแถวห้องไว้ระหว่างตรวจ-บันทึก กันสองคนจองห้องเดียวกันวันเดียวกันพร้อมกัน
router.post('/', async (req, res) => {
  const b = req.body;
  if (!Number.isInteger(Number(b.room_id)) || Number(b.room_id) < 1) return error(res, 400, 'เลือกห้องพัก');
  if (!b.guest_name || b.guest_name.length > 120) return error(res, 400, 'กรอกชื่อ-นามสกุลผู้เข้าพัก');
  if (!b.guest_phone || !validPhone(b.guest_phone)) return error(res, 400, 'กรอกเบอร์โทรให้ถูกต้อง');
  const message = validateStay(b.check_in_date, b.check_out_date);
  if (message) return error(res, 400, message);

  const result = await transaction(async (q) => {
    const rooms = await q('SELECT * FROM rooms WHERE id = ? FOR UPDATE', [b.room_id]);
    if (rooms.length === 0) return { code: 404, message: 'ไม่พบห้อง' };
    if (rooms[0].status === 'maintenance') return { code: 400, message: 'ห้องนี้ปิดซ่อม จองไม่ได้' };

    const clash = await q(
      `SELECT b.id FROM bookings b WHERE b.room_id = ? AND ${OVERLAP_SQL} LIMIT 1`,
      [b.room_id, b.check_out_date, b.check_in_date],
    );
    if (clash.length > 0) return { code: 409, message: 'ห้องไม่ว่างในช่วงวันที่เลือก ปฏิเสธการจอง' };

    const ins = await q(
      `INSERT INTO bookings (user_id, room_id, guest_name, guest_phone, check_in_date, check_out_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, b.room_id, b.guest_name, b.guest_phone, b.check_in_date, b.check_out_date],
    );
    return { id: ins.insertId };
  });

  if (result.code) return error(res, result.code, result.message);
  ok(res, { id: result.id }, 'จองห้องสำเร็จ');
});

// PUT /api/bookings/:id/cancel  ยกเลิกการจอง (เจ้าของการจอง หรือ staff/admin) ได้เฉพาะที่ยังไม่ Check in
router.put('/:id/cancel', async (req, res) => {
  const rows = await query('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
  if (rows.length === 0 || (rows[0].user_id !== req.user.id && !isStaff(req.user))) {
    return error(res, 404, 'ไม่พบการจอง');
  }
  // เงื่อนไข status อยู่ใน WHERE ด้วย กันกดซ้ำหรือชนกับการ Check in
  const result = await query("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'booked'", [
    req.params.id,
  ]);
  if (result.affectedRows === 0) return error(res, 400, 'ยกเลิกได้เฉพาะการจองที่ยังไม่ Check in');
  ok(res, null, 'ยกเลิกการจองแล้ว');
});

// PUT /api/bookings/:id/check-in  Check in (staff, admin)
// ต้องเป็นการจองที่ยัง booked, ถึงวันเข้าพักแล้ว, ยังไม่เลยวันออก และห้องต้องว่าง
router.put('/:id/check-in', allow('staff', 'admin'), async (req, res) => {
  const result = await transaction(async (q) => {
    const rows = await q('SELECT * FROM bookings WHERE id = ? FOR UPDATE', [req.params.id]);
    if (rows.length === 0) return { code: 404, message: 'ไม่พบการจอง' };
    const booking = rows[0];
    if (booking.status !== 'booked') return { code: 400, message: 'Check in ได้เฉพาะการจองที่ยังไม่ Check in' };
    if (today() < booking.check_in_date) return { code: 400, message: 'ยังไม่ถึงวันเข้าพัก' };
    if (today() >= booking.check_out_date) return { code: 400, message: 'เลยวันออกแล้ว Check in ไม่ได้' };

    const rooms = await q('SELECT * FROM rooms WHERE id = ? FOR UPDATE', [booking.room_id]);
    if (rooms[0].status !== 'available') return { code: 409, message: 'ห้องยังไม่ว่าง (มีผู้พักอยู่หรือปิดซ่อม)' };

    await q("UPDATE bookings SET status = 'checked_in', checked_in_at = NOW(), staff_id = ? WHERE id = ?", [
      req.user.id, booking.id,
    ]);
    await q("UPDATE rooms SET status = 'occupied' WHERE id = ?", [booking.room_id]);
    return {};
  });
  if (result.code) return error(res, result.code, result.message);
  ok(res, null, 'Check in แล้ว');
});

// PUT /api/bookings/:id/check-out  Check out (staff, admin) ต้อง Check in แล้วเท่านั้น
router.put('/:id/check-out', allow('staff', 'admin'), async (req, res) => {
  const result = await transaction(async (q) => {
    const rows = await q('SELECT * FROM bookings WHERE id = ? FOR UPDATE', [req.params.id]);
    if (rows.length === 0) return { code: 404, message: 'ไม่พบการจอง' };
    const booking = rows[0];
    if (booking.status !== 'checked_in') return { code: 400, message: 'Check out ได้เฉพาะการจองที่ Check in แล้ว' };

    await q('SELECT id FROM rooms WHERE id = ? FOR UPDATE', [booking.room_id]);
    await q("UPDATE bookings SET status = 'checked_out', checked_out_at = NOW(), staff_id = ? WHERE id = ?", [
      req.user.id, booking.id,
    ]);
    await q("UPDATE rooms SET status = 'available' WHERE id = ?", [booking.room_id]);
    return {};
  });
  if (result.code) return error(res, result.code, result.message);
  ok(res, null, 'Check out แล้ว');
});

module.exports = router;
