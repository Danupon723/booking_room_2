// /api/auth — สมัครสมาชิก เข้าสู่ระบบ (UC-01) ข้อมูลส่วนตัว เปลี่ยนรหัสผ่าน
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { query } = require('../db');
const { ok, error, validPhone, validEmail } = require('../helpers');
const { createToken, login } = require('../auth');

const FIELDS = 'id, full_name, email, phone, role, created_at';

// POST /api/auth/register  สมัครสมาชิก (ได้บทบาท user เสมอ)
// body: full_name, email, password, phone
router.post('/register', async (req, res) => {
  const { full_name, email, password, phone } = req.body;
  if (!full_name || full_name.length > 120) return error(res, 400, 'กรอกชื่อ-นามสกุล (ไม่เกิน 120 ตัว)');
  if (!email || !validEmail(email) || email.length > 190) return error(res, 400, 'รูปแบบอีเมลไม่ถูกต้อง');
  if (!password || password.length < 8) return error(res, 400, 'รหัสผ่านอย่างน้อย 8 ตัวอักษร');
  if (phone && !validPhone(phone)) return error(res, 400, 'รูปแบบเบอร์โทรไม่ถูกต้อง');

  const hash = await bcrypt.hash(password, 10);
  const result = await query(
    "INSERT INTO users (full_name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, 'user')",
    [full_name, email.toLowerCase(), hash, phone || null],
  );
  ok(res, { id: result.insertId }, 'สมัครสมาชิกแล้ว');
});

// POST /api/auth/login  body: email, password
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return error(res, 400, 'กรอกอีเมลและรหัสผ่าน');

  const rows = await query('SELECT * FROM users WHERE email = ?', [String(email).toLowerCase()]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(String(password), user.password_hash))) {
    return error(res, 401, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
  }
  delete user.password_hash;
  ok(res, { token: createToken(user), user }, 'เข้าสู่ระบบสำเร็จ');
});

// GET /api/auth/me  ข้อมูลของคนที่ login อยู่
router.get('/me', login, async (req, res) => {
  const rows = await query(`SELECT ${FIELDS} FROM users WHERE id = ?`, [req.user.id]);
  ok(res, rows[0]);
});

// PUT /api/auth/me  แก้ข้อมูลส่วนตัว  body: full_name, phone
router.put('/me', login, async (req, res) => {
  const { full_name, phone } = req.body;
  if (!full_name || full_name.length > 120) return error(res, 400, 'กรอกชื่อ-นามสกุล (ไม่เกิน 120 ตัว)');
  if (phone && !validPhone(phone)) return error(res, 400, 'รูปแบบเบอร์โทรไม่ถูกต้อง');

  await query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [full_name, phone || null, req.user.id]);
  ok(res, null, 'บันทึกข้อมูลส่วนตัวแล้ว');
});

// PUT /api/auth/password  เปลี่ยนรหัสผ่าน  body: old_password, new_password
router.put('/password', login, async (req, res) => {
  const { old_password, new_password } = req.body;
  if (!new_password || new_password.length < 8) {
    return error(res, 400, 'รหัสผ่านใหม่ต้องยาวอย่างน้อย 8 ตัวอักษร');
  }
  const rows = await query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await bcrypt.compare(String(old_password || ''), rows[0].password_hash))) {
    return error(res, 400, 'รหัสผ่านเดิมไม่ถูกต้อง');
  }
  const hash = await bcrypt.hash(new_password, 10);
  await query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
  ok(res, null, 'เปลี่ยนรหัสผ่านแล้ว');
});

module.exports = router;
