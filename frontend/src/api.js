import axios from 'axios'
import { ref } from 'vue'

// ---------- session (หน้าบ้านกันได้แค่การเข้าหน้า สิทธิ์จริงตรวจที่ backend) ----------
export const roleNames = { admin: 'ผู้ดูแลระบบ', staff: 'พนักงาน', guest: 'ผู้เข้าพัก' }
export const getToken = () => localStorage.getItem('token')
export const getRole = () => localStorage.getItem('role')
export const canAccess = (roles) => !roles || roles.includes(getRole())

export function saveSession({ token, role }) {
  localStorage.setItem('token', token)
  localStorage.setItem('role', role)
}

export const clearSession = () => ['token', 'role'].forEach((key) => localStorage.removeItem(key))


export const toast = ref({ show: false })
export const busy = ref(false) 
const notify = (text, color = 'success') => (toast.value = { show: true, text, color })


export async function send(call, successMessage) {
  busy.value = true
  try {
    await call()
    if (successMessage) notify(successMessage)
    return true
  } catch (err) {
    notify(err.response?.data?.message || 'เกิดข้อผิดพลาด', 'error')
    return false
  } finally {
    busy.value = false
  }
}

// แนบ token ทุก request
export function setupAxios() {
  axios.interceptors.request.use((config) => {
    if (getToken()) config.headers.Authorization = `Bearer ${getToken()}`
    return config
  })
}

// ---------- ตาราง: ดึงรายการจาก url + สร้าง headers จาก { ฟิลด์: 'หัวคอลัมน์' } ----------
export const cols = (columns) => Object.entries(columns).map(([key, title]) => ({ key, title }))

export function useList(url) {
  const items = ref([])
  const loading = ref(true)
  axios.get(url).then((res) => {
    items.value = res.data
    loading.value = false
  })
  return { items, loading }
}
