<template>
  <v-container>
    <h2 class="text-h5 mb-4">จัดการห้อง</h2>
    <v-data-table
      :headers="cols({ room_number: 'ห้อง', room_type_name: 'ประเภท', price_per_night: 'ราคา/คืน', status: 'สถานะ', actions: 'จัดการ' })"
      :items
      :loading
    >
      <template #item.status="{ value }">{{ roomStatusNames[value] || value }}</template>
      <template #item.actions="{ item }">
        <v-btn v-if="item.status !== 'occupied'" size="small" @click="toggle(item)">
          {{ item.status === 'maintenance' ? 'เปิดใช้งาน' : 'ปิดซ่อม' }}
        </v-btn>
      </template>
    </v-data-table>
  </v-container>
</template>

<script setup>
import axios from 'axios'
import { cols, useList, send, roomStatusNames } from '../api'

const { items, loading, load } = useList('/api/rooms')

async function toggle(item) {
  const status = item.status === 'maintenance' ? 'available' : 'maintenance'
  if (await send(() => axios.put(`/api/rooms/${item.id}/status`, { status }), 'เปลี่ยนสถานะห้องเรียบร้อย')) load()
}
</script>
