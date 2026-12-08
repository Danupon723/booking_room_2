# ระบบจองห้องพักโรงแรม

```
hotel/
├── frontend/   Vue 3 + Vuetify 4 + vue-router 5 + axios  (http://localhost:5173)
└── backend/    Node.js + Express 5 + SQLite (node:sqlite) (http://127.0.0.1:3000)
```

## รันโปรเจกต์ (เปิด 2 เทอร์มินัล)

```sh
cd backend
npm install      # ครั้งแรกเท่านั้น
npm run dev
```

```sh
cd frontend
npm install      # ครั้งแรกเท่านั้น
npm run dev
```

frontend ส่ง `/api` ต่อไปที่ backend ผ่าน proxy ใน `frontend/vite.config.js`
บัญชีทดสอบและรายละเอียด API อยู่ใน [backend/README.md](backend/README.md)
