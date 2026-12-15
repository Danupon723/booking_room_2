// ตรวจ JWT Token และสิทธิ์ตามบทบาท
const jwt = require('jsonwebtoken');
const { query } = require('./db');
const { error } = require('./helpers');

const SECRET = process.env.JWT_SECRET || 'change-this-secret-key';

// สร้าง token (ลงนามด้วย SECRET) อายุ 8 ชั่วโมง
function createToken(user) {
  return jwt.sign({ id: user.id }, SECRET, { expiresIn: '8h' });
}

// middleware: ต้อง login ก่อน
// รับ token จาก header "Authorization: Bearer xxx"
// อ่านผู้ใช้จากฐานข้อมูลทุกครั้ง เพื่อให้การเปลี่ยนบทบาท/ลบผู้ใช้มีผลทันที
async function login(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  let payload;
  try {
    payload = jwt.verify(token, SECRET);
  } catch {
    return error(res, 401, 'กรุณาเข้าสู่ระบบ');
  }
  const rows = await query('SELECT id, full_name, email, role FROM users WHERE id = ?', [payload.id]);
  if (rows.length === 0) return error(res, 401, 'กรุณาเข้าสู่ระบบ');
  req.user = rows[0];
  next();
}

// middleware: อนุญาตเฉพาะบทบาทที่กำหนด เช่น allow('admin') หรือ allow('staff', 'admin')
function allow(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return error(res, 403, 'ไม่มีสิทธิ์ใช้งานส่วนนี้');
    next();
  };
}

module.exports = { createToken, login, allow };
