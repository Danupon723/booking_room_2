# ผังงาน Login flow

```mermaid
flowchart TD
    A([เปิดหน้า /]) --> B{มี token?}
    B -- มี --> Z([ไปหน้า /app])
    B -- ไม่มี --> C[กรอกอีเมล + รหัสผ่าน]
    C --> D["POST /api/auth/login"]
    D --> E{กรอกครบ?}
    E -- ไม่ครบ --> X[400 แสดง toast]
    E -- ครบ --> F{พบผู้ใช้ และรหัสผ่านตรง?}
    F -- ไม่ตรง --> Y[401 แสดง toast]
    F -- ตรง --> G[สร้าง JWT 8 ชม. ตอบ token, user]
    G --> H[เก็บ token, role, name ใน localStorage]
    H --> Z
```

- ทุก request แนบ `Authorization: Bearer <token>` ถ้าได้ 401 จะล้าง session แล้วกลับหน้า login
- ไฟล์ที่เกี่ยวข้อง: `frontend/src/page/login.vue`, `frontend/src/api.js`, `backend/routes/auth.js`, `backend/auth.js`
