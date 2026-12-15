// ทดสอบ API จริง ต้องเปิด backend และรัน seed ไว้ก่อน  (npm run seed && npm start)
// รัน: npm run test:api
const test = require('node:test');
const assert = require('node:assert');
const { today } = require('../helpers');

const URL = 'http://localhost:' + (process.env.PORT || 3000) + '/api';

// เรียก API ด้วย token ที่ระบุ คืน { status, body }
async function call(token, path, method = 'GET', body) {
  const res = await fetch(URL + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

async function loginAs(email, password) {
  const r = await call('', '/auth/login', 'POST', { email, password });
  assert.strictEqual(r.status, 200);
  return r.body.data.token;
}

function addDays(days) {
  const d = new Date(today() + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const stamp = Date.now();
const roomNumber = 'T' + String(stamp).slice(-8);
let admin, staff, user, roomId, bookingId;

test('UC-01 Login รหัสผิด ได้ 401', async () => {
  const r = await call('', '/auth/login', 'POST', { email: 'admin@example.com', password: 'wrong' });
  assert.strictEqual(r.status, 401);
});

test('UC-01 Login ถูกต้อง ได้ token', async () => {
  admin = await loginAs('admin@example.com', 'admin1234');
  staff = await loginAs('staff@example.com', 'staff1234');
  user = await loginAs('user@example.com', 'user12345');
});

test('ไม่มี token ได้ 401 / ไม่มี API ได้ 404', async () => {
  assert.strictEqual((await call('', '/rooms')).status, 401);
  assert.strictEqual((await call(admin, '/nothing')).status, 404);
});

test('สิทธิ์: user เพิ่มห้องไม่ได้ (403) / user ดูรายการ user ไม่ได้ (403)', async () => {
  assert.strictEqual((await call(user, '/rooms', 'POST', { room_number: 'X1', room_type_id: 1 })).status, 403);
  assert.strictEqual((await call(user, '/users')).status, 403);
});

test('UC-04 Admin เพิ่มห้อง: ข้อมูลผิด 400, สำเร็จ 200, เลขห้องซ้ำ 400', async () => {
  assert.strictEqual((await call(admin, '/rooms', 'POST', { room_type_id: 1 })).status, 400);
  const types = (await call(admin, '/room-types')).body.data;
  const body = { room_number: roomNumber, room_type_id: types[0].id, floor: 9 };
  const r = await call(admin, '/rooms', 'POST', body);
  assert.strictEqual(r.status, 200);
  roomId = r.body.data.id;
  assert.strictEqual((await call(admin, '/rooms', 'POST', body)).status, 400);
});

const guest = { guest_name: 'ผู้เข้าพักทดสอบ', guest_phone: '0812345678' };

test('UC-02 จองห้อง: วันที่ผิด 400', async () => {
  const r = await call(user, '/bookings', 'POST', {
    ...guest, room_id: roomId, check_in_date: addDays(3), check_out_date: addDays(2),
  });
  assert.strictEqual(r.status, 400);
});

test('UC-02 จองห้อง: สำเร็จ แล้วห้องไม่อยู่ในรายการห้องว่างของช่วงนั้น', async () => {
  const r = await call(user, '/bookings', 'POST', {
    ...guest, room_id: roomId, check_in_date: addDays(10), check_out_date: addDays(12),
  });
  assert.strictEqual(r.status, 200);
  bookingId = r.body.data.id;

  const free = await call(user, `/rooms?check_in=${addDays(11)}&check_out=${addDays(13)}`);
  assert.ok(!free.body.data.some((x) => x.id === roomId));
  const after = await call(user, `/rooms?check_in=${addDays(12)}&check_out=${addDays(14)}`);
  assert.ok(after.body.data.some((x) => x.id === roomId)); // วันออกเดิม = วันเข้าใหม่ จองต่อได้
});

test('UC-02 จองห้อง: ช่วงวันซ้อน ถูกปฏิเสธ 409', async () => {
  const r = await call(user, '/bookings', 'POST', {
    ...guest, room_id: roomId, check_in_date: addDays(11), check_out_date: addDays(13),
  });
  assert.strictEqual(r.status, 409);
});

test('การจองเห็นในประวัติของตัวเอง และผ่านการคำนวณราคา', async () => {
  const r = await call(user, '/bookings/mine');
  const mine = r.body.data.find((b) => b.id === bookingId);
  assert.strictEqual(mine.nights, 2);
  assert.strictEqual(Number(mine.total_price), 2 * Number(mine.price_per_night));
});

test('UC-03 Check in ก่อนถึงวันเข้าพัก 400 / user Check in ไม่ได้ 403', async () => {
  assert.strictEqual((await call(staff, `/bookings/${bookingId}/check-in`, 'PUT')).status, 400);
  assert.strictEqual((await call(user, `/bookings/${bookingId}/check-in`, 'PUT')).status, 403);
});

test('UC-03 Check in / Check out ของการจองที่เริ่มวันนี้', async () => {
  const r = await call(user, '/bookings', 'POST', {
    ...guest, room_id: roomId, check_in_date: today(), check_out_date: addDays(1),
  });
  assert.strictEqual(r.status, 200);
  const id = r.body.data.id;

  assert.strictEqual((await call(staff, `/bookings/${id}/check-out`, 'PUT')).status, 400); // ยังไม่ Check in
  assert.strictEqual((await call(staff, `/bookings/${id}/check-in`, 'PUT')).status, 200);
  assert.strictEqual((await call(staff, `/rooms/${roomId}`)).body.data.status, 'occupied');
  assert.strictEqual((await call(staff, `/bookings/${id}/check-in`, 'PUT')).status, 400); // ซ้ำ
  assert.strictEqual((await call(staff, `/bookings/${id}/check-out`, 'PUT')).status, 200);
  assert.strictEqual((await call(staff, `/rooms/${roomId}`)).body.data.status, 'available');
  assert.strictEqual((await call(staff, `/bookings/${id}`)).body.data.status, 'checked_out');
});

test('UC-03 ไม่มีการจอง → 404', async () => {
  assert.strictEqual((await call(staff, '/bookings/999999999/check-in', 'PUT')).status, 404);
});

test('ยกเลิกการจอง: ได้ครั้งเดียว', async () => {
  assert.strictEqual((await call(user, `/bookings/${bookingId}/cancel`, 'PUT')).status, 200);
  assert.strictEqual((await call(user, `/bookings/${bookingId}/cancel`, 'PUT')).status, 400);
});

test('UC-05 Admin เพิ่ม ค้นหา แก้ไข ลบ User', async () => {
  const email = `t${stamp}@example.com`;
  const bad = await call(admin, '/users', 'POST', { full_name: 'ทดสอบ', email: 'abc', password: 'test12345', role: 'user' });
  assert.strictEqual(bad.status, 400);

  const add = await call(admin, '/users', 'POST', { full_name: 'ทดสอบ', email, password: 'test12345', role: 'user' });
  assert.strictEqual(add.status, 200);
  const id = add.body.data.id;
  assert.strictEqual((await call(admin, '/users', 'POST', { full_name: 'ซ้ำ', email, password: 'test12345', role: 'user' })).status, 400);

  const found = await call(admin, '/users?q=' + encodeURIComponent(email));
  assert.strictEqual(found.body.data.length, 1);

  await call(admin, '/users/' + id, 'PUT', { full_name: 'ชื่อใหม่', role: 'staff' });
  const after = await call(admin, '/users/' + id);
  assert.strictEqual(after.body.data.full_name, 'ชื่อใหม่');
  assert.strictEqual(after.body.data.role, 'staff');

  assert.strictEqual((await call(admin, '/users/' + id, 'DELETE')).status, 200);
  assert.strictEqual((await call(admin, '/users/' + id)).status, 404);
});

test('UC-05 ลบผู้ใช้ที่มีประวัติการจอง ไม่ได้ (400)', async () => {
  const users = (await call(admin, '/users?q=user@example.com')).body.data;
  assert.strictEqual((await call(admin, '/users/' + users[0].id, 'DELETE')).status, 400);
});

test('ลบห้องที่มีประวัติการจอง ไม่ได้ (400)', async () => {
  assert.strictEqual((await call(admin, '/rooms/' + roomId, 'DELETE')).status, 400);
});
