# คู่มือติดตั้งบน VPS (Docker)

โครงสร้าง: `frontend` (nginx เสิร์ฟหน้าเว็บ + proxy `/api`) → `backend` (Node + SQLite) 
มีเฉพาะ frontend ที่เปิดพอร์ต 80 สู่ภายนอก; backend อยู่ในเครือข่ายภายในของ Docker
ฐานข้อมูล (SQLite) เก็บใน Docker volume ชื่อ `hotel-data` จึงไม่หายเมื่อ rebuild

## 1. ติดตั้ง Docker (Ubuntu/Debian)
```sh
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER   # แล้วออก/เข้า SSH ใหม่
docker compose version
```
VPS ควรมี RAM อย่างน้อย 1 GB

## 2. ดึงโค้ด
```sh
git clone <URL ของ repo> booking
cd booking
```

## 3. ตั้งค่า `.env`
```sh
cp .env.example .env
# สร้างรหัสลับแล้วใส่ใน JWT_SECRET
openssl rand -hex 48
nano .env
```
ห้าม commit ไฟล์ `.env` (อยู่ใน `.gitignore` แล้ว) ถ้าไม่ตั้ง `JWT_SECRET` compose จะไม่ยอมเริ่ม

## 4. เริ่มระบบ
```sh
docker compose up -d --build
docker compose ps        # ทั้ง 2 บริการต้องเป็น healthy
```
เปิดเบราว์เซอร์ที่ `http://<IP ของ VPS>` และเปิดพอร์ต 80 (และ 443 ถ้าใช้ HTTPS) ในไฟร์วอลล์ เช่น `sudo ufw allow 80,443/tcp`

## ⚠️ ก่อนเปิดใช้งานจริง: เปลี่ยนบัญชีทดสอบ
ครั้งแรกที่ฐานข้อมูลว่าง backend จะสร้างบัญชี `admin@hotel.test / admin1234`, `staff@hotel.test / staff1234`,
`guest@hotel.test / guest1234` ซึ่งเป็นรหัสที่ทุกคนรู้ **ต้องลบหรือเปลี่ยนรหัสก่อนเปิดให้คนอื่นเข้า**
(ปัจจุบันโค้ดยังไม่มีหน้าเปลี่ยนรหัสผ่าน ต้องแก้ที่ `backend/src/db.js` หรือแก้ในฐานข้อมูลโดยตรง)

## ดู log
```sh
docker compose logs -f            # ทุกบริการ
docker compose logs -f backend    # เฉพาะ backend
```

## อัปเดตเวอร์ชัน
```sh
git pull
docker compose up -d --build
```
ข้อมูลใน volume ไม่ถูกลบ (ห้ามใช้ `docker compose down -v` เพราะจะลบฐานข้อมูล)

## สำรองและกู้คืนข้อมูล
```sh
# สำรอง (ควรหยุด backend ชั่วคราวเพื่อให้ไฟล์สมบูรณ์)
docker compose stop backend
docker run --rm -v booking_hotel-data:/data -v "$PWD":/backup alpine \
  tar czf /backup/hotel-backup-$(date +%F).tar.gz -C /data .
docker compose start backend

# กู้คืน
docker compose stop backend
docker run --rm -v booking_hotel-data:/data -v "$PWD":/backup alpine \
  sh -c "rm -rf /data/* && tar xzf /backup/hotel-backup-YYYY-MM-DD.tar.gz -C /data && chown -R 1000:1000 /data"
docker compose start backend
```
ชื่อ volume คือ `<ชื่อโฟลเดอร์โปรเจกต์>_hotel-data` (ตรวจด้วย `docker volume ls`) ควรตั้ง cron สำรองทุกวันและเก็บไฟล์ไว้นอก VPS

## HTTPS
ข้อมูลล็อกอิน (รหัสผ่าน, token) วิ่งผ่านเครือข่าย ควรใช้ HTTPS เสมอ มี 2 ทางเลือก:
1. **Cloudflare** (ง่ายสุด): ชี้โดเมนมาที่ VPS เปิดพร็อกซี แล้วตั้ง SSL เป็น Full
2. **Caddy บนเครื่อง VPS** ออกใบรับรองให้อัตโนมัติ: ตั้ง `WEB_PORT=8080` ใน `.env` 
   ติดตั้ง Caddy แล้วใส่ `/etc/caddy/Caddyfile`:
   ```
   your-domain.com {
       reverse_proxy 127.0.0.1:8080
   }
   ```
   (ชี้ DNS ของโดเมนมาที่ IP VPS ก่อน และเปิดพอร์ต 80/443)
