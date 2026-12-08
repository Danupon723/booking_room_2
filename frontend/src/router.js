import { createRouter, createWebHistory } from 'vue-router'
import { getToken, canAccess } from './api'

const page = (file) => () => import(`./page/${file}.vue`)
const STAFF = ['staff', 'admin']

// [ไฟล์หน้า (= path), ชื่อเมนู, ไอคอน, role ที่เข้าได้ (ไม่ใส่ = ทุก role)]
const appPages = [
  ['home', 'หน้าแรก', 'mdi-home'],
  ['bookinglist', 'จองห้องพัก', 'mdi-bed', ['guest']],
  ['myBookings', 'การจองของฉัน', 'mdi-calendar-check', ['guest']],
  ['bookings', 'รายการจองทั้งหมด', 'mdi-format-list-bulleted', STAFF],
  ['checkin', 'เช็คอิน/เช็คเอาท์', 'mdi-key', STAFF],
  ['rooms', 'จัดการห้อง', 'mdi-door', ['admin']],
  ['staff', 'จัดการพนักงาน', 'mdi-account-group', ['admin']],
  ['reports', 'รายงาน', 'mdi-chart-bar', ['admin']],
].map(([file, title, icon, roles]) => ({
  path: file === 'home' ? '' : file,
  component: page(file),
  meta: { title, icon, roles },
}))

export const menuItems = () =>
  appPages.filter((p) => canAccess(p.meta.roles)).map((p) => ({ ...p.meta, to: `/app/${p.path}` }))

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: page('login'), meta: { public: true } },
    { path: '/register', component: page('register'), meta: { public: true } },
    { path: '/app', component: page('dashborad'), children: appPages },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach((to) => {
  if (to.meta.public) return getToken() ? '/app' : true
  if (!getToken()) return '/'
  if (!canAccess(to.meta.roles)) return '/app'
})

export default router

