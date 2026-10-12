<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { Search, RefreshCw, BookOpen, Film, AlertCircle, SlidersHorizontal, ArrowUpDown } from 'lucide-vue-next'
import VideoCard from '@/components/VideoCard.vue'
import Pagination from '@/components/Pagination.vue'
import VideoModal from '@/components/VideoModal.vue'
import InstructionModal from '@/components/InstructionModal.vue'
import { fetchVideos } from '@/services/api'

const videos = ref([])
const total = ref(0)
const page = ref(1)
const totalPages = ref(1)
const limit = ref(12)
const searchDraft = ref('')
const search = ref('')
const pageInput = ref('1')
const loading = ref(false)
const error = ref('')
const selectedVideo = ref(null)
const showInstructions = ref(false)
const sortMode = ref('name')

let searchTimer = null

const totalLabel = computed(() => {
  const value = Number(total.value) || 0
  if (value % 10 === 1 && value % 100 !== 11) return `${value} видео`
  if ([2, 3, 4].includes(value % 10) && ![12, 13, 14].includes(value % 100)) return `${value} видео`
  return `${value} видео`
})

const displayedVideos = computed(() => {
  const copy = [...videos.value]
  if (sortMode.value === 'size') return copy.sort((a, b) => (b.size || 0) - (a.size || 0))
  return copy.sort((a, b) => String(a.displayName || a.name).localeCompare(String(b.displayName || b.name), 'ru'))
})

function normalizedResponse(data) {
  const list = Array.isArray(data?.data) ? data.data : Array.isArray(data?.date) ? data.date : []
  const pagination = data?.pagination || {}
  return {
    list,
    total: Number(pagination.total ?? data?.total ?? list.length),
    currentPage: Number(pagination.currentPage ?? page.value),
    totalPages: Math.max(1, Number(pagination.totalPage ?? data?.totalPages ?? 1)),
  }
}

async function loadVideos() {
  loading.value = true
  error.value = ''
  try {
    const raw = await fetchVideos({ page: page.value, limit: limit.value, query: search.value })
    const data = normalizedResponse(raw)
    videos.value = data.list
    total.value = data.total
    page.value = data.currentPage || page.value
    totalPages.value = data.totalPages
    pageInput.value = String(page.value)
  } catch (err) {
    error.value = err?.message || 'Не удалось загрузить список видео'
    videos.value = []
  } finally {
    loading.value = false
  }
}

function submitSearch() {
  clearTimeout(searchTimer)
  search.value = searchDraft.value.trim()
  page.value = 1
  loadVideos()
}

function clearSearch() {
  searchDraft.value = ''
  search.value = ''
  page.value = 1
  loadVideos()
}

function scheduleSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => submitSearch(), 450)
}

function goToPage(nextPage) {
  const target = Math.min(Math.max(1, Number(nextPage) || 1), totalPages.value)
  page.value = target
  pageInput.value = String(target)
  loadVideos()
}

function goToEnteredPage() {
  goToPage(pageInput.value)
}

function onLimitChange() {
  page.value = 1
  loadVideos()
}

function refresh() {
  loadVideos()
}

onMounted(loadVideos)
watch(limit, onLimitChange)
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="brand-wrap">
        <div class="brand-icon"><Film :size="20" /></div>
        <div>
          <div class="brand-title">Видеоархив</div>
          <div class="brand-subtitle">локальный media server</div>
        </div>
      </div>
      <div class="top-actions">
        <div class="server-pill"><span class="status-dot"></span> Сервер онлайн</div>
        <button class="ghost-btn" @click="showInstructions = true"><BookOpen :size="17" /> Инструкция</button>
      </div>
    </header>

    <main class="content">
      <section class="hero">
        <div>
          <div class="eyebrow">Каталог файлов</div>
          <h1>Все видео в одном месте</h1>
          <p>Поиск по имени файла, быстрый просмотр и сохранение прогресса.</p>
        </div>
        <div class="hero-stat">
          <strong>{{ total }}</strong>
          <span>доступно</span>
        </div>
      </section>

      <section class="toolbar">
        <form class="search-box" @submit.prevent="submitSearch">
          <Search :size="18" />
          <input v-model="searchDraft" type="search" placeholder="Поиск по имени файла…" @input="scheduleSearch" />
          <button v-if="searchDraft" class="search-clear" type="button" title="Очистить" @click="clearSearch">×</button>
        </form>

        <div class="toolbar-right">
          <label class="select-control">
            <SlidersHorizontal :size="16" />
            <span>На странице</span>
            <select v-model.number="limit">
              <option :value="12">12</option>
              <option :value="24">24</option>
              <option :value="48">48</option>
            </select>
          </label>
          <label class="select-control">
            <ArrowUpDown :size="16" />
            <select v-model="sortMode">
              <option value="name">По имени</option>
              <option value="size">По размеру</option>
            </select>
          </label>
          <button class="icon-ghost" :class="{ spinning: loading }" title="Обновить" @click="refresh"><RefreshCw :size="18" /></button>
        </div>
      </section>

      <div v-if="error" class="error-box">
        <AlertCircle :size="18" />
        <div>
          <strong>Не удалось загрузить видео</strong>
          <span>{{ error }}</span>
        </div>
        <button class="retry-btn" @click="refresh">Повторить</button>
      </div>

      <div v-else-if="loading" class="video-grid">
        <div v-for="n in limit" :key="n" class="skeleton-card">
          <div class="skeleton-thumb"></div>
          <div class="skeleton-line"></div>
          <div class="skeleton-line short"></div>
        </div>
      </div>

      <div v-else-if="displayedVideos.length === 0" class="empty-state">
        <div class="empty-icon"><Film :size="28" /></div>
        <h2>{{ search ? 'Ничего не найдено' : 'Видео пока нет' }}</h2>
        <p>{{ search ? 'Попробуйте изменить запрос или очистить поиск.' : 'Когда сервер найдёт файлы, они появятся здесь.' }}</p>
        <button v-if="search" class="primary-btn" @click="clearSearch">Сбросить поиск</button>
      </div>

      <template v-else>
        <div class="results-head">
          <span>{{ totalLabel }}</span>
          <span v-if="search">по запросу «{{ search }}»</span>
        </div>
        <section class="video-grid">
          <VideoCard v-for="video in displayedVideos" :key="video.id" :video="video" @open="selectedVideo = $event" />
        </section>

        <div class="bottom-pagination">
          <Pagination :current-page="page" :total-pages="totalPages" @change="goToPage" />
          <form v-if="totalPages > 1" class="page-jump" @submit.prevent="goToEnteredPage">
            <span>Страница</span>
            <input v-model="pageInput" inputmode="numeric" />
            <span>из {{ totalPages }}</span>
          </form>
        </div>
      </template>
    </main>

    <VideoModal :video="selectedVideo" @close="selectedVideo = null" />
    <InstructionModal v-if="showInstructions" @close="showInstructions = false" />
  </div>
</template>
