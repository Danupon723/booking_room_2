import express from 'express'
import { db } from './db.js'
import { hashPassword, verifyPassword } from './password.js'
import { createToken, requireAuth, requireRole } from './auth.js'

const app = express()
app.use(express.json())

// ---------- helpers ----------
const BOOKING_SELECT = `
  SELECT b.id, b.room_id AS roomId, r.number AS room, u.name AS guestName,
         b.check_in AS checkIn, b.check_out AS checkOut, b.status
  FROM bookings b
  JOIN rooms r ON r.id = b.room_id
  JOIN users u ON u.id = b.user_id`
const findBooking = (id) => db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(id)

// ---------- public ----------
app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body
  db.prepare(`INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'guest')`).run(
    name,
    email.toLowerCase(),
    hashPassword(password)
  )
  res.status(201).json({ message: 'สมัครสมาชิกสำเร็จ' })
})

app.post('/api/login', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(req.body.email)
  if (!verifyPassword(req.body.password, user.password_hash)) return res.status(401).json({ message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' })
  res.json({ token: createToken(user), role: user.role, name: user.name })
})

// ---------- ต้อง login ----------
app.use('/api', requireAuth)

app.get('/api/rooms', (req, res) => {
  const where = req.user.role === 'guest' ? `WHERE status = 'ว่าง'` : ''
  res.json(db.prepare(`SELECT id, number, type, price, status FROM rooms ${where} ORDER BY number`).all())
})

// guest เห็นเฉพาะของตัวเอง staff/admin เห็นทั้งหมด
app.get('/api/bookings', (req, res) => {
  const rows =
    req.user.role === 'guest'
      ? db.prepare(`${BOOKING_SELECT} WHERE b.user_id = ? ORDER BY b.check_in DESC`).all(req.user.id)
      : db.prepare(`${BOOKING_SELECT} ORDER BY b.check_in DESC`).all()
  res.json(rows)
})

app.post('/api/bookings', requireRole('guest'), (req, res) => {
  const { roomId, checkIn, checkOut } = req.body
  const { lastInsertRowid } = db
    .prepare('INSERT INTO bookings (user_id, room_id, check_in, check_out) VALUES (?, ?, ?, ?)')
    .run(req.user.id, roomId, checkIn, checkOut)
  res.status(201).json(findBooking(lastInsertRowid))
})

// แก้วันที่ { checkIn, checkOut } หรือเปลี่ยนสถานะ { status }
app.put('/api/bookings/:id', (req, res) => {
  const { checkIn, checkOut, status } = req.body
  const id = req.params.id

  if (status !== undefined) {
    db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, id)
  } else {
    db.prepare('UPDATE bookings SET check_in = ?, check_out = ? WHERE id = ?').run(checkIn, checkOut, id)
  }

  res.json(findBooking(id))
})

app.get('/api/staff', requireRole('admin'), (req, res) => {
  res.json(
    db.prepare(`SELECT id, name, email, role FROM users WHERE role IN ('admin', 'staff') ORDER BY role, name`).all()
  )
})

// สรุปต่อห้อง: จำนวนการจอง คืน และรายได้ (ไม่นับที่ยกเลิก)
app.get('/api/reports', requireRole('admin'), (req, res) => {
  res.json(
    db
      .prepare(
        `SELECT r.number AS room, r.type,
                COUNT(b.id) AS bookings,
                COALESCE(SUM(CAST(julianday(b.check_out) - julianday(b.check_in) AS INTEGER)), 0) AS nights,
                COALESCE(SUM(CAST(julianday(b.check_out) - julianday(b.check_in) AS INTEGER) * r.price), 0) AS revenue
         FROM rooms r
         LEFT JOIN bookings b ON b.room_id = r.id AND b.status != 'ยกเลิกแล้ว'
         GROUP BY r.id
         ORDER BY r.number`
      )
      .all()
  )
})

const port = Number(process.env.PORT) || 3000
const host = process.env.HOST || '127.0.0.1' // ใน Docker ตั้ง HOST=0.0.0.0 (พอร์ตไม่เปิดสู่ภายนอก, เข้าได้ผ่าน nginx เท่านั้น)
app.listen(port, host, () => console.log(`API พร้อมที่ http://${host}:${port}`))
