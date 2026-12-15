// /api/users — Admin เพิ่ม ลบ แก้ไข ค้นหา User (UC-05)
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { query } = require('../db');
const { ok, error, validPhone, validEmail } = require('../helpers');

const FIELDS = 'id, full_name, email, phone, role, created_at';
const ROLES = ['user', 'staff', 'admin'];

// ตรวจข้อมูลผู้ใช้ก่อนบันทึก คืนข้อความ error หรือ '' ถ้าถูกต้อง
function validate(b) {
  if (!b.full_name || b.full_name.length > 120) return 'กรอกชื่อ-นามสกุล (ไม่เกิน 120 ตัว)';
  if (!ROLES.includes(b.role)) return 'เลือกบทบาท user, staff หรือ admin';
  if (b.phone && !validPhone(b.phone)) return 'รูปแบบเบอร์โทรไม่ถูกต้อง';
  return '';
}

// GET /api/users?q=สมชาย&role=staff  ค้นหา/รายชื่อผู้ใช้ (q ค้นจากชื่อ อีเมล เบอร์โทร)
router.get('/', async (req, res) => {
  const where = [];
  const values = [];
  if (req.query.q) {
    where.push('(full_name LIKE ? OR email LIKE ? OR phone LIKE ?)');
    values.push(...Array(3).fill('%' + req.query.q + '%'));
  }
  if (req.query.role) {
    where.push('role = ?');
    values.push(req.query.role);
  }
  const sql = `SELECT ${FIELDS} FROM users` + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY id';
  ok(res, await query(sql, values));
});

// GET /api/users/:id  ผู้ใช้ 1 คน
router.get('/:id', async (req, res) => {
  const rows = await query(`SELECT ${FIELDS} FROM users WHERE id = ?`, [req.params.id]);
  if (rows.length === 0) return error(res, 404, 'ไม่พบผู้ใช้');
  ok(res, rows[0]);
});

// POST /api/users  เพิ่มผู้ใช้  body: full_name, email, password, phone, role
router.post('/', async (req, res) => {
  const b = req.body;
  if (!b.email || !validEmail(b.email) || b.email.length > 190) return error(res, 400, 'รูปแบบอีเมลไม่ถูกต้อง');
  if (!b.password || b.password.length < 8) return error(res, 400, 'รหัสผ่านอย่างน้อย 8 ตัวอักษร');
  const message = validate(b);
  if (message) return error(res, 400, message);

  const hash = await bcrypt.hash(b.password, 10);
  const result = await query(
    'INSERT INTO users (full_name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)',
    [b.full_name, b.email.toLowerCase(), hash, b.phone || null, b.role],
  );
  ok(res, { id: result.insertId }, 'เพิ่มผู้ใช้แล้ว');
});

// PUT /api/users/:id  แก้ไขผู้ใช้  body: full_name, phone, role  (ไม่แก้อีเมลและรหัสผ่านที่นี่)
router.put('/:id', async (req, res) => {
  const b = req.body;
  const message = validate(b);
  if (message) return error(res, 400, message);
  // กัน admin ลดบทบาทตัวเองจนไม่เหลือใครเป็น admin
  if (Number(req.params.id) === req.user.id && b.role !== 'admin') {
    return error(res, 400, 'เปลี่ยนบทบาทของตัวเองไม่ได้');
  }

  const result = await query('UPDATE users SET full_name = ?, phone = ?, role = ? WHERE id = ?', [
    b.full_name, b.phone || null, b.role, req.params.id,
  ]);
  if (result.affectedRows === 0) return error(res, 404, 'ไม่พบผู้ใช้');
  ok(res, null, 'แก้ไขผู้ใช้แล้ว');
});

// PUT /api/users/:id/reset-password  คืนค่ารหัสผ่าน  body: password
router.put('/:id/reset-password', async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 8) return error(res, 400, 'รหัสผ่านอย่างน้อย 8 ตัวอักษร');

  const hash = await bcrypt.hash(password, 10);
  const result = await query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.params.id]);
  if (result.affectedRows === 0) return error(res, 404, 'ไม่พบผู้ใช้');
  ok(res, null, 'รีเซ็ตรหัสผ่านแล้ว');
});

// DELETE /api/users/:id  ลบผู้ใช้ (ลบตัวเองไม่ได้ / ผู้ที่มีประวัติการจองลบไม่ได้ เพราะ FK RESTRICT)
router.delete('/:id', async (req, res) => {
  if (Number(req.params.id) === req.user.id) return error(res, 400, 'ลบตัวเองไม่ได้');
  const result = await query('DELETE FROM users WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return error(res, 404, 'ไม่พบผู้ใช้');
  ok(res, null, 'ลบผู้ใช้แล้ว');
});

module.exports = router;
