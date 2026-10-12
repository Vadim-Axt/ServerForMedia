<script setup>
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-vue-next'

const props = defineProps({
  currentPage: { type: Number, required: true },
  totalPages: { type: Number, required: true },
})

const emit = defineEmits(['change'])

function visiblePages() {
  const total = props.totalPages
  const current = props.currentPage
  const result = []
  const start = Math.max(1, Math.min(current - 2, total - 4))
  const end = Math.min(total, start + 4)
  for (let page = start; page <= end; page += 1) result.push(page)
  return result
}
</script>

<template>
  <div v-if="totalPages > 1" class="pagination">
    <button class="page-btn icon-btn" :disabled="currentPage === 1" title="Первая" @click="emit('change', 1)"><ChevronsLeft :size="17" /></button>
    <button class="page-btn icon-btn" :disabled="currentPage === 1" title="Назад" @click="emit('change', currentPage - 1)"><ChevronLeft :size="17" /></button>
    <button
      v-for="page in visiblePages()"
      :key="page"
      class="page-btn"
      :class="{ active: page === currentPage }"
      @click="emit('change', page)"
    >{{ page }}</button>
    <button class="page-btn icon-btn" :disabled="currentPage === totalPages" title="Вперёд" @click="emit('change', currentPage + 1)"><ChevronRight :size="17" /></button>
    <button class="page-btn icon-btn" :disabled="currentPage === totalPages" title="Последняя" @click="emit('change', totalPages)"><ChevronsRight :size="17" /></button>
  </div>
</template>
