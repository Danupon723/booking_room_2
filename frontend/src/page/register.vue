<template>
  <v-container class="d-flex align-center justify-center h-screen">
    <v-card width="400" title="สมัครสมาชิก">
      <v-form class="pa-4" @submit.prevent="register">
        <v-text-field v-model="form.full_name" label="ชื่อ-นามสกุล" />
        <v-text-field v-model="form.email" type="email" label="อีเมล" />
        <v-text-field v-model="form.phone" label="เบอร์โทร (ไม่บังคับ)" />
        <v-text-field v-model="form.password" type="password" label="รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)" />
        <v-btn type="submit" color="primary" block :loading="busy">สมัครสมาชิก</v-btn>
        <p class="text-center mt-4">มีบัญชีแล้ว? <router-link to="/">เข้าสู่ระบบ</router-link></p>
      </v-form>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { send, busy } from '../api'

const router = useRouter()
const form = ref({})

async function register() {
  if (await send(() => axios.post('/api/auth/register', form.value), 'สมัครสมาชิกสำเร็จ กรุณาเข้าสู่ระบบ')) router.push('/')
}
</script>
