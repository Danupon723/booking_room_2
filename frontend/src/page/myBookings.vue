<template>
  <v-container>
    <h2 class="text-h5 mb-4">การจองของฉัน</h2>
    <v-data-table
      :headers="cols({ room_number: 'ห้อง', check_in_date: 'เช็คอิน', check_out_date: 'เช็คเอาท์', total_price: 'ราคารวม', status: 'สถานะ', actions: 'จัดการ' })"
      :items
      :loading
    >
      <template #item.status="{ value }">{{ statusNames[value] || value }}</template>
      <template #item.actions="{ item }">
        <v-btn v-if="item.status === 'booked'" icon="mdi-close-circle" variant="text" color="error" size="small" @click="cancel(item)" />
      </template>
    </v-data-table>
  </v-container>
</template>

<script setup>
import axios from 'axios'
import { cols, useList, send, statusNames } from '../api'

const { items, loading, load } = useList('/api/bookings/mine')

async function cancel(item) {
  if (await send(() => axios.put(`/api/bookings/${item.id}/cancel`), 'ยกเลิกการจองเรียบร้อย')) load()
}
</script>
