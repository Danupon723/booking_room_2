// เชื่อมต่อ MySQL (ค่ามาจาก environment)
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'booking',
  dateStrings: true, // ให้วันที่ออกมาเป็นข้อความ 2026-10-26
});

// ใช้ query(sql, [ค่า]) ได้ทุกไฟล์ คืนค่าเป็นแถวข้อมูล
async function query(sql, values = []) {
  const [rows] = await pool.query(sql, values);
  return rows;
}

// รันหลายคำสั่งเป็นชุดเดียว (สำเร็จทั้งหมดหรือยกเลิกทั้งหมด)
// fn รับฟังก์ชัน q(sql, [ค่า]) ที่ใช้แทน query ภายในชุดนี้
async function transaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(async (sql, values = []) => (await conn.query(sql, values))[0]);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { pool, query, transaction };
