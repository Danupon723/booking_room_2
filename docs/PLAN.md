# แผนทำโปรเจคระบบจองห้องพัก ตั้งแต่เริ่ม

ทำ backend ก่อน เพราะ frontend ต้องมี API ให้เรียก และเทสต์แต่ละขั้นก่อนไปขั้นต่อไป

## ขั้นที่ 0: เตรียมเครื่อง

- ติดตั้ง Node.js 24 ขึ้นไป (backend ตั้ง `engines` ไว้ที่ `>=24`)
- ติดตั้ง MySQL แล้วสร้าง DB ชื่อ `booking` หรือใช้ Docker:

  ```
  docker run -d --name room-mysql -e MYSQL_ALLOW_EMPTY_PASSWORD=yes -e MYSQL_DATABASE=booking -p 3306:3306 mysql:8
  ```

- สร้างโฟลเดอร์ `room/` แล้วรัน `git init` ที่รากโฟลเดอร์

## ขั้นที่ 1: Backend

```
mkdir backend && cd backend
npm init -y
npm install express cors mysql2 bcryptjs jsonwebtoken
npm install -D nodemon
```

แก้ `package.json` ให้มี `scripts`:

```json
"seed": "node seed.js",
"start": "node server.js",
"dev": "nodemon -L server.js"
```

### ไฟล์ที่เขียน เรียงตามลำดับ (แต่ละไฟล์ใช้ของไฟล์ก่อนหน้า)

| ลำดับ | ไฟล์ | ทำอะไร |
|---|---|---|
| 1 | `schema.sql` | สร้าง 4 ตาราง: `users`, `room_types`, `rooms`, `bookings` |
| 2 | `db.js` | ต่อ MySQL แล้วส่งออกฟังก์ชัน `query` และ `transaction` |
| 3 | `helpers.js` | `ok`, `error` และตัวตรวจข้อมูล (วันที่ เบอร์โทร อีเมล) |
| 4 | `auth.js` | สร้าง JWT (`createToken`), middleware `login` และ `allow(role)` |
| 5 | `server.js` | สร้างแอป Express ใส่ `cors` กับ `express.json` และตัวจัดการ 404/error เริ่มต้นเปิดแค่ route auth ก่อน |
| 6 | `routes/auth.js` | `register`, `login`, `me` แล้วเทสต์ด้วย Postman |
| 7 | `routes/room-types.js` | CRUD ประเภทห้อง (แก้ได้เฉพาะ admin) |
| 8 | `routes/rooms.js` | ดู/เพิ่ม/แก้/ลบห้อง และเปลี่ยนสถานะปิดซ่อม |
| 9 | `routes/bookings.js` | จองห้อง (กันจองซ้ำช่วงวัน), ยกเลิก, เช็คอิน, เช็คเอาท์ |
| 10 | `routes/users.js` | admin จัดการผู้ใช้ |
| 11 | `seed.js` | สร้างตารางและข้อมูลตัวอย่าง (admin, staff, user และห้อง) รันด้วย `npm run seed` |
| 12 | `tests/` | เทสต์ตรรกะและเทสต์ API |

ทุกครั้งที่เพิ่ม route ต้องกลับมาเพิ่มบรรทัด `app.use('/api/...', ...)` ใน `server.js` ด้วย

## ขั้นที่ 2: Frontend

```
npm create vite@latest frontend -- --template vue
cd frontend
npm install vuetify @mdi/font vue-router axios
```

### ไฟล์ที่เขียน เรียงตามลำดับ

| ลำดับ | ไฟล์ | ทำอะไร |
|---|---|---|
| 1 | `vite.config.js` | ตั้ง proxy `/api` ไปที่ `http://127.0.0.1:3000` เพื่อไม่ต้องแก้ CORS |
| 2 | `src/api.js` | แกนกลาง: session (token/role), `send`, `useList`, `cols`, `setupAxios` |
| 3 | `src/main.js` | ติดตั้ง Vuetify, router และเรียก `setupAxios()` |
| 4 | `src/App.vue` | `<v-app>`, `<router-view/>` และ toast แจ้งเตือน |
| 5 | `src/router.js` | รายการหน้า, สิทธิ์ตาม role, `beforeEach` กันคนที่ยังไม่ login |
| 6 | `src/page/login.vue`, `register.vue` | เรียก `/api/auth/login` และ `/api/auth/register` |
| 7 | `src/page/dashborad.vue` | เมนูข้างตาม role + `<router-view/>` |
| 8 | `src/page/home.vue` | หน้าแรกแสดงการ์ดเมนู |
| 9 | `bookinglist.vue`, `myBookings.vue` | ฝั่งผู้เข้าพัก: จองห้อง ดูและยกเลิกการจอง |
| 10 | `bookings.vue`, `checkin.vue` | ฝั่ง staff: ดูรายการจอง เช็คอิน/เช็คเอาท์ |
| 11 | `rooms.vue`, `staff.vue` | ฝั่ง admin: จัดการห้อง ดูรายชื่อพนักงาน |

เขียน `login.vue` ให้ใช้ได้ก่อน แล้วค่อยทำหน้าอื่น เพื่อเช็คว่า token ถูกเก็บและแนบไปกับ request จริง

## ขั้นที่ 3: ทดสอบทั้งระบบ

1. Terminal 1: `cd backend && npm run seed && npm run dev`
2. Terminal 2: `cd frontend && npm run dev` แล้วเปิด `http://localhost:5173`
3. ทดสอบตามบทบาท:
   - `user@example.com / user12345`: จองห้อง แล้วยกเลิก
   - `staff@example.com / staff1234`: เช็คอิน/เช็คเอาท์
   - `admin@example.com / admin1234`: ปิดซ่อมห้อง ดูพนักงาน

## ขั้นที่ 4: ส่งงาน

- เพิ่ม `.gitignore` ที่ `backend/` (อย่างน้อยต้องมี `node_modules`)
- `git add`, `commit`, `push`
