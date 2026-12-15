<template>
  <v-container>
    <h2 class="text-h5 mb-4">จัดการพนักงาน</h2>
    <v-data-table :headers="cols({ full_name: 'ชื่อ', email: 'อีเมล', phone: 'เบอร์โทร', role: 'ตำแหน่ง' })" :items :loading>
      <template #item.role="{ value }">{{ roleNames[value] }}</template>
    </v-data-table>
  </v-container>
</template>

<script setup>
import { cols, useList, roleNames } from '../api'

const { items, loading } = useList('/api/users?role=staff')
</script>
