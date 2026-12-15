<template>
  <v-container>
    <h2 class="text-h5 mb-4">รายการจองทั้งหมด</h2>
    <v-data-table
      :headers="cols({ id: 'เลขที่', room_number: 'ห้อง', guest_name: 'ผู้เข้าพัก', check_in_date: 'เช็คอิน', check_out_date: 'เช็คเอาท์', status: 'สถานะ' })"
      :items
      :loading
    >
      <template #item.status="{ value }">{{ statusNames[value] || value }}</template>
    </v-data-table>
  </v-container>
</template>

<script setup>
import { cols, useList, statusNames } from '../api'

const { items, loading } = useList('/api/bookings')
</script>
