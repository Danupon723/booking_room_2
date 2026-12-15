// ฟังก์ชันช่วยที่ใช้ซ้ำหลายไฟล์

// ตอบกลับเมื่อสำเร็จ: { status, message, data }
function ok(res, data = null, message = 'สำเร็จ') {
  res.json({ status: 'success', message, data });
}

// ตอบกลับเมื่อผิดพลาด เช่น error(res, 404, 'ไม่พบข้อมูล')
function error(res, code, message) {
  res.status(code).json({ status: 'error', message, data: null });
}

// วันนี้ รูปแบบ 2026-10-26
function today() {
  return new Date().toLocaleDateString('sv-SE');
}

// เป็นวันที่รูปแบบ YYYY-MM-DD และมีอยู่จริงหรือไม่ (เช่น 2026-02-30 ไม่ผ่าน)
function isDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d = new Date(text + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

// ตรวจช่วงวันเข้าพัก-ออก คืนข้อความ error หรือ '' ถ้าถูกต้อง
// ต้องเข้าพักตั้งแต่วันนี้เป็นต้นไป และวันออกต้องหลังวันเข้าอย่างน้อย 1 คืน
function validateStay(checkIn, checkOut) {
  if (!isDate(checkIn) || !isDate(checkOut)) return 'เลือกวันที่เข้าพักและวันที่ออก (รูปแบบ YYYY-MM-DD)';
  if (checkIn < today()) return 'วันที่เข้าพักต้องไม่ก่อนวันนี้';
  if (checkOut <= checkIn) return 'วันที่ออกต้องหลังวันที่เข้าพักอย่างน้อย 1 คืน';
  return '';
}

// ตรวจเบอร์โทร: ตัวเลข 9-15 หลัก อนุญาต + และ - ได้
function validPhone(phone) {
  return /^\+?[\d-]{9,20}$/.test(phone) && phone.replace(/\D/g, '').length >= 9;
}

function validEmail(email) {
  return /^\S+@\S+\.\S+$/.test(email);
}


// เงื่อนไข SQL หาการจองที่ช่วงวันซ้อนกับ [checkIn, checkOut)
// ซ้อนกันเมื่อ เข้าเดิม < ออกใหม่ และ ออกเดิม > เข้าใหม่ (วันออกกับวันเข้าตรงกันไม่ถือว่าซ้อน)
const OVERLAP_SQL =
  "b.status IN ('booked','checked_in') AND b.check_in_date < ? AND b.check_out_date > ?";

module.exports = { ok, error, today, isDate, validateStay, validPhone, validEmail, OVERLAP_SQL };
