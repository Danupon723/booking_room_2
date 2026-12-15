<template>
  <v-container>
    <h2 class="text-h5 mb-4">เช็คอิน/เช็คเอาท์</h2>
    <v-data-table
      :headers="cols({ id: 'เลขที่', room_number: 'ห้อง', guest_name: 'ผู้เข้าพัก', check_in_date: 'เช็คอิน', check_out_date: 'เช็คเอาท์', status: 'สถานะ', actions: 'จัดการ' })"
      :items
      :loading
    >
      <template #item.status="{ value }">{{ statusNames[value] || value }}</template>
      <template #item.actions="{ item }">
        <v-btn v-if="next[item.status]" color="primary" size="small" @click="advance(item)">{{ next[item.status].label }}</v-btn>
      </template>
    </v-data-table>
  </v-container>
</template>

<script setup>
import axios from 'axios'
import { cols, useList, send, statusNames } from '../api'

const { items, loading, load } = useList('/api/bookings')

// สถานะปัจจุบัน -> ปุ่มที่กดได้ และ endpoint ของ backend
const next = {
  booked: { label: 'เช็คอิน', path: 'check-in' },
  checked_in: { label: 'เช็คเอาท์', path: 'check-out' },
}

async function advance(item) {
  const { label, path } = next[item.status]
  if (await send(() => axios.put(`/api/bookings/${item.id}/${path}`), `${label}เรียบร้อย`)) load()
}
</script>
