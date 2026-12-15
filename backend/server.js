// จุดเริ่มของ Back-end: รวม router ทุกไฟล์
const express = require('express');
const cors = require('cors');
const { login, allow } = require('./auth');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  req.body = req.body || {}; // กันกรณีไม่ได้ส่ง body มา
  next();
});

// ---- API ----
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', login, allow('admin'), require('./routes/users'));
app.use('/api/room-types', login, require('./routes/room-types'));
app.use('/api/rooms', login, require('./routes/rooms'));
app.use('/api/bookings', login, require('./routes/bookings'));

// ไม่พบ API → 404
app.use((req, res) => {
  res.status(404).json({ status: 'error', message: 'ไม่พบ API นี้', data: null });
});

// จัดการ error ทุกชนิดที่จุดเดียว (Exception Handling)
app.use((err, req, res, next) => {
  console.error(err.message);
  let code = 500;
  let message = 'ระบบขัดข้อง';
  if (err.type === 'entity.parse.failed') { code = 400; message = 'รูปแบบ JSON ไม่ถูกต้อง'; }
  if (err.code === 'ER_DUP_ENTRY') { code = 400; message = 'ข้อมูลซ้ำกับที่มีอยู่แล้ว'; }
  if (err.code === 'ER_ROW_IS_REFERENCED_2') { code = 400; message = 'ลบไม่ได้ เพราะมีข้อมูลอื่นอ้างถึงอยู่'; }
  if (err.code === 'ER_NO_REFERENCED_ROW_2') { code = 400; message = 'ไม่พบข้อมูลที่อ้างถึง'; }
  res.status(code).json({ status: 'error', message, data: null });
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log('API พร้อมที่ http://localhost:' + PORT));
}
module.exports = app;
