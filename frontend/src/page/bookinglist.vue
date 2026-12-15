<template>
  <v-container>
    <h2 class="text-h5 mb-4">จองห้องพัก</h2>
    <v-data-table
      :headers="cols({ room_number: 'ห้อง', room_type_name: 'ประเภท', price_per_night: 'ราคา/คืน', status: 'สถานะ', actions: '' })"
      :items
      :loading
    >
      <template #item.status="{ value }">{{ roomStatusNames[value] || value }}</template>
      <template #item.actions="{ item }">
        <v-btn color="primary" size="small" :disabled="item.status === 'maintenance'" @click="pick(item)">จอง</v-btn>
      </template>
    </v-data-table>
  </v-container>

  <v-dialog v-model="open" max-width="420">
    <v-card :title="`จองห้อง ${room?.room_number}`">
      <v-card-text>
        <v-text-field v-model="form.guest_name" label="ชื่อ-นามสกุลผู้เข้าพัก" />
        <v-text-field v-model="form.guest_phone" label="เบอร์โทร" />
        <v-text-field v-model="form.check_in_date" type="date" label="เช็คอิน" />
        <v-text-field v-model="form.check_out_date" type="date" label="เช็คเอาท์" />
      </v-card-text>
      <v-card-actions>
        <v-btn @click="open = false">ปิด</v-btn>
        <v-btn color="primary" :loading="busy" @click="book">บันทึก</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { cols, useList, send, busy, getName, roomStatusNames } from '../api'

const router = useRouter()
const { items, loading } = useList('/api/rooms')
const room = ref(null) // ห้องที่กดจอง
const open = ref(false)
const form = ref({})

function pick(item) {
  room.value = item
  form.value = { guest_name: getName() || '' }
  open.value = true
}

async function book() {
  const ok = await send(() => axios.post('/api/bookings', { room_id: room.value.id, ...form.value }), 'จองห้องเรียบร้อย')
  if (ok) router.push('/app/myBookings')
}
</script>
