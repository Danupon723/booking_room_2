# ระบบจองห้องพักโรงแรม (Room Booking)

เว็บแอปจองห้องพักโรงแรม มี 3 บทบาท: **guest** (ผู้เข้าพัก), **staff** (พนักงาน), **admin** (ผู้ดูแล)

| ส่วน | เทคโนโลยี | ที่อยู่ตอนรัน |
|---|---|---|
| `frontend/` | Vue 3 + Vuetify 4 + vue-router 5 + axios + Vite | http://localhost:5173 |
| `backend/` | Node.js + Express 5 + SQLite (`node:sqlite`) + JWT | http://127.0.0.1:3000 |
| `database/` | สคริปต์ SQL ของฐานข้อมูล (`hotel.sql`) | - |

```
booking/
├── frontend/          หน้าเว็บ (src/page = แต่ละหน้า, router.js = เส้นทาง, api.js = ตัวช่วยเรียก API)
├── backend/           API (src/server.js = เส้นทาง API, db.js = ฐานข้อมูล, auth.js = ตรวจสิทธิ์)
├── database/          hotel.sql
└── docker-compose.yml รันทั้งระบบด้วย Docker
```

---

## 1. สิ่งที่ต้องติดตั้งก่อน

- **Node.js เวอร์ชัน 22.5 ขึ้นไป** (ต้องมี `node:sqlite` ในตัว) ตรวจสอบด้วย `node -v`
- **Git** สำหรับดึงโค้ด
- (ไม่บังคับ) **Docker** ถ้าอยากรันแบบ Docker

## 2. ดึงโค้ด

```sh
git clone https://github.com/Danupon723/Room-Booking.git
cd Room-Booking
```

## 3. ตั้งค่า backend (ทำครั้งแรกครั้งเดียว)

```sh
cd backend
npm install
```

สร้างไฟล์ `.env` โดยคัดลอกจาก `.env.example`

```sh
# macOS / Linux / Git Bash
cp .env.example .env
# Windows PowerShell
Copy-Item .env.example .env
```

แล้วเปิด `.env` ใส่ค่า `JWT_SECRET` (ใช้เซ็นชื่อ token) สร้างค่าสุ่มได้ด้วย

```sh
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> ไฟล์ `.env` ไม่ถูก commit ขึ้น Git ห้ามเอาค่าจริงไปโพสต์ที่ไหน

## 4. รันโปรเจกต์ (เปิด 2 เทอร์มินัล)

**เทอร์มินัลที่ 1: backend**

```sh
cd backend
npm run dev
```

เห็นว่า server ทำงานที่ `http://127.0.0.1:3000` ก็พร้อมแล้ว ฐานข้อมูลถูกสร้างอัตโนมัติที่ `backend/data/hotel.db` พร้อมข้อมูลตัวอย่างตอนรันครั้งแรก

**เทอร์มินัลที่ 2: frontend**

```sh
cd frontend
npm install      # ครั้งแรกเท่านั้น
npm run dev
```

เปิดเบราว์เซอร์ไปที่ **http://localhost:5173** (frontend ส่งคำขอ `/api` ต่อไปที่ backend ให้เองผ่าน proxy ใน `frontend/vite.config.js` จึงต้องรัน backend ไว้ด้วยเสมอ)

## 5. บัญชีสำหรับทดลองใช้ (dev เท่านั้น)

| บทบาท | อีเมล | รหัสผ่าน | ทำอะไรได้ |
|---|---|---|---|
| guest | guest@hotel.test | guest1234 | ดูห้องว่าง จองห้อง ดู/แก้การจองของตัวเอง |
| staff | staff@hotel.test | staff1234 | ดูการจองทั้งหมด เช็กอิน |
| admin | admin@hotel.test | admin1234 | ทุกอย่าง + จัดการห้อง พนักงาน และดูรายงาน |

สมัครสมาชิกใหม่ที่หน้า `/register` จะได้เป็น guest เสมอ

## 6. คำสั่งที่ใช้บ่อย

| คำสั่ง | โฟลเดอร์ | ทำอะไร |
|---|---|---|
| `npm run dev` | backend | รัน API (รีสตาร์ทเองเมื่อแก้โค้ด) |
| `npm start` | backend | รัน API แบบปกติ (ไม่ watch) |
| `npm run reset-db` | backend | ลบฐานข้อมูลเพื่อเริ่มใหม่ (หยุด server ก่อน แล้วข้อมูลตัวอย่างจะถูกสร้างใหม่ตอน start) |
| `npm run dev` | frontend | รันหน้าเว็บโหมดพัฒนา |
| `npm run build` | frontend | build หน้าเว็บสำหรับใช้งานจริง (ผลลัพธ์อยู่ใน `dist/`) |
| `npm run preview` | frontend | ดูผล build ที่ได้ |

## 7. รันด้วย Docker (ทางเลือก)

```sh
docker compose up --build
```

เปิด **http://localhost:8080** ข้อมูลเก็บใน volume `hotel-data` ตั้งค่า secret ผ่านตัวแปร `JWT_SECRET` ได้ เช่น

```sh
JWT_SECRET=ค่าสุ่มของคุณ docker compose up --build
```

(ถ้าไม่ตั้ง จะใช้ค่า dev ตั้งต้นซึ่งไม่ปลอดภัย ห้ามใช้จริง)

## 8. API โดยสรุป

ทุก endpoint ยกเว้น register/login ต้องส่งหัว `Authorization: Bearer <token>`

| Method | Path | สิทธิ์ | หมายเหตุ |
|---|---|---|---|
| POST | `/api/register` | ทุกคน | `{ name, email, password }` สร้างเป็น guest |
| POST | `/api/login` | ทุกคน | คืน `{ token, role, name }` token อายุ 8 ชม. |
| GET | `/api/rooms` | login แล้ว | guest เห็นเฉพาะห้องที่เปิดให้จอง |
| GET | `/api/bookings` | login แล้ว | guest เห็นของตัวเอง, staff/admin เห็นทั้งหมด |
| POST | `/api/bookings` | guest | `{ roomId, checkIn, checkOut }` |
| PUT | `/api/bookings/:id` | เจ้าของ / staff / admin | `{ checkIn, checkOut }` หรือ `{ status }` |
| GET | `/api/staff` | admin | รายชื่อพนักงาน |
| GET | `/api/reports` | admin | สรุปต่อห้อง: การจอง จำนวนคืน รายได้ |

รายละเอียดเพิ่มเติมอยู่ที่ [backend/README.md](backend/README.md)

## 9. แก้ปัญหาที่พบบ่อย

| อาการ | สาเหตุ / วิธีแก้ |
|---|---|
| `Found another Vite dev process for this project` | มี `npm run dev` ของ frontend รันค้างอยู่แล้ว ปิดตัวเก่า (Ctrl+C หรือ `taskkill /PID <เลข> /F`) แล้วรันใหม่ |
| backend ไม่ขึ้น / error เรื่อง `node:sqlite` | Node เก่าเกินไป อัปเป็น 22.5 ขึ้นไป |
| backend error เรื่อง `.env` หรือ `JWT_SECRET` | ยังไม่ได้สร้าง `backend/.env` ทำตามข้อ 3 |
| หน้าเว็บขึ้นแต่ login ไม่ได้ / เรียก API ไม่ผ่าน | ยังไม่ได้รัน backend หรือ backend ไม่ได้อยู่ที่พอร์ต 3000 |
| อยากล้างข้อมูลทั้งหมดเริ่มใหม่ | หยุด backend แล้วรัน `npm run reset-db` ใน `backend` |

## 10. สำหรับคนที่อยากเรียนโค้ด frontend

อ่านลำดับการไล่โค้ดทีละไฟล์ได้ที่ [frontend/process.md](frontend/process.md)
