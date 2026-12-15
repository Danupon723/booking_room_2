<template>
  <v-container class="d-flex align-center justify-center h-screen">
    <v-card width="400" title="เข้าสู่ระบบ">
      <v-form class="pa-4" @submit.prevent="login">
        <v-text-field v-model="form.email" type="email" label="อีเมล" />
        <v-text-field v-model="form.password" type="password" label="รหัสผ่าน" />
        <v-btn type="submit" color="primary" block :loading="busy">เข้าสู่ระบบ</v-btn>
        <p class="text-center mt-4">ยังไม่มีบัญชี? <router-link to="/register">สมัครสมาชิก</router-link></p>
      </v-form>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { saveSession, send, busy } from '../api'

const router = useRouter()
const form = ref({})

async function login() {
  if (await send(async () => saveSession(await axios.post('/api/auth/login', form.value)))) router.push('/app')
}
</script>
