<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import VideoThumbnail from './components/VideoThumbnail.vue'
import {
  Play,
  Search,
  Film,
  X,
  ChevronLeft,
  ChevronRight,
  Folder
} from 'lucide-vue-next'

// Реактивные состояния

const videos = ref([])
const totalVideos = ref(0)
const totalPages = ref(1)
const currentPage = ref(1)
const inputPage = ref(currentPage.value)
const searchQuery = ref('')
const selectedVideo = ref(null)
const isLoading = ref(false)

// Дебаунс для ввода в строку поиска
let searchTimeout = null

// Форматирование размера файла
const formatSize = (bytes) => {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}

// Загрузка списка видео с сервера
const fetchVideos = async () => {
  isLoading.value = true
  try {
    const params = new URLSearchParams({
      page: currentPage.value,
      limit: 12,
      q: searchQuery.value.trim()
    })

    const res = await fetch(`/api/videos?${params.toString()}`)
    const data = await res.json()

    videos.value = data.data || []
    totalVideos.value = data.pagination?.total || 0
    totalPages.value = data.pagination?.totalPages || 1
  } catch (err) {
    console.error('Ошибка загрузки списка видео:', err)
  } finally {
    isLoading.value = false
  }
}

// Поиск с задержкой (Debounce)
const onSearchInput = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    currentPage.value = 1
    fetchVideos()
  }, 300)
}

// Сброс поиска
const clearSearch = () => {
  searchQuery.value = ''
  currentPage.value = 1
  fetchVideos()
}

// Переключение страниц
const changePage = (newPage) => {
  if (newPage >= 1 && newPage <= totalPages.value) {
    currentPage.value = newPage
    fetchVideos()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

// Переход на страницу из инпута
const goToPage = () => {
  let page = Number(inputPage.value)
  if (isNaN(page)) {
    inputPage.value = currentPage.value
    return
  }
  // ограничиваем диапазон
  page = Math.min(Math.max(Math.floor(page), 1), totalPages.value)
  if(page !== currentPage.value) {
    changePage(page)
  } else {
    inputPage.value = page
  }
}

// Синхронизация инпута при изменении текущей страницы
watch(currentPage, (val) => {
  inputPage.value = val
})

// Открытие и закрытие плеера
const openPlayer = (video) => {
  selectedVideo.value = video
}

const closePlayer = () => {
  selectedVideo.value = null
}

// Закрытие плеера по клавише Esc
const handleKeyDown = (e) => {
  if (e.key === 'Escape' && selectedVideo.value) {
    closePlayer()
  }
}

onMounted(() => {
  fetchVideos()
  window.addEventListener('keydown', handleKeyDown)
})
</script>

<template>
  <div class="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">

    <!-- Шапка приложения -->
    <header class="sticky top-0 z-20 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-4 lg:px-8 py-4">
      <div class="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">

        <!-- Логотип -->
        <div class="flex items-center gap-3">
          <div class="p-2 bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 rounded-xl">
            <Film class="w-6 h-6" />
          </div>
          <div>
            <h1 class="text-xl font-bold tracking-tight text-white">Media Server</h1>
            <p class="text-xs text-slate-400">Локальный видеостриминг</p>
          </div>
        </div>

        <!-- Поиск -->
        <div class="relative w-full sm:w-80">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input v-model="searchQuery" @input="onSearchInput" type="text" placeholder="Поиск по названию или пути..."
            class="w-full bg-slate-950/80 border border-slate-800 rounded-lg pl-9 pr-9 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition" />
          <button v-if="searchQuery" @click="clearSearch"
            class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition">
            <X class="w-4 h-4" />
          </button>
        </div>

      </div>
    </header>

    <!-- Основной контент -->
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-8 flex flex-col">

      <!-- Заголовок секции и статистика -->
      <div class="flex items-center justify-between mb-6">
        <div class="text-sm text-slate-400">
          Всего найдено: <span class="font-semibold text-slate-200">{{ totalVideos }}</span> видео
        </div>
      </div>

      <!-- Загрузка -->
      <div v-if="isLoading" class="flex-1 flex items-center justify-center py-20">
        <div class="animate-spin rounded-full h-10 w-10 border-2 border-indigo-500 border-t-transparent"></div>
      </div>

      <!-- Пустой результат -->
      <div v-else-if="videos.length === 0" class="flex-1 flex flex-col items-center justify-center text-center py-20">
        <Film class="w-16 h-16 text-slate-700 mb-4 stroke-1" />
        <h2 class="text-lg font-medium text-slate-300">Видеофайлы не найдены</h2>
        <p class="text-sm text-slate-500 mt-1">Попробуйте изменить запрос или проверить директории на сервере.</p>
      </div>

      <!-- Сетка карточек -->
      <div v-else class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        <div v-for="video in videos" :key="video.id" @click="openPlayer(video)"
          class="group bg-slate-900/60 border border-slate-800/80 rounded-xl overflow-hidden hover:border-indigo-500/50 hover:bg-slate-900 transition duration-200 cursor-pointer flex flex-col">
          <!-- Превью на клиенте -->
          <div class="relative aspect-video border-b border-slate-800/80 overflow-hidden">
            <VideoThumbnail :stream-url="`/api/videos/${video.id}/stream`" :alt="video.name" />

            <!-- Источник (папка) -->
            <span
              class="absolute top-2 left-2 px-2 py-0.5 bg-black/70 backdrop-blur text-[10px] text-indigo-300 rounded flex items-center gap-1 font-medium z-10">
              <Folder class="w-3 h-3" /> {{ video.baseDirName }}
            </span>

            <!-- Формат -->
            <span
              class="absolute bottom-2 right-2 px-1.5 py-0.5 bg-slate-900/90 backdrop-blur text-[10px] uppercase tracking-wider text-slate-300 rounded font-mono border border-slate-800 z-10">
              {{ video.ext.replace('.', '') }}
            </span>
          </div>

          <!-- Метаданные -->
          <div class="p-4 flex-1 flex flex-col justify-between">
            <h2 class="font-medium text-slate-200 line-clamp-2 mb-2 group-hover:text-indigo-300 transition"
              :title="video.name">
              {{ video.name }}
            </h2>
            <div class="flex items-center justify-between text-xs text-slate-400">
              <span>{{ formatSize(video.size) }}</span>
              <span class="truncate max-w-[120px] opacity-60" :title="video.relativePath">{{ video.relativePath
                }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Пагинация -->
      <div v-if="totalPages > 1" class="mt-8 flex items-center justify-center gap-2">
        <button @click="changePage(currentPage - 1)" :disabled="currentPage === 1"
          class="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition">
          <ChevronLeft class="w-5 h-5" />
        </button>

        <span class="text-sm text-slate-400 px-4">
          Страница <span class="text-white font-medium">{{ currentPage }}</span> из <span
            class="text-white font-medium">{{ totalPages }}</span>
        </span>

        <button @click="changePage(currentPage + 1)" :disabled="currentPage === totalPages"
          class="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition">
          <ChevronRight class="w-5 h-5" />
        </button>

        <!-- Разделитель -->
        <div class="w-px h-6 bg-slate-800 mx-2"></div>

        <!-- Инпут перехода на страницу -->
        <input v-model.number="inputPage" @keyup.enter="goToPage" @blur="goToPage" type="number" :min="1"
          :max="totalPages" placeholder="№"
          class="w-16 px-2 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-center text-sm focus:outline-none focus:border-slate-600 transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />

      </div>

    </main>

    <!-- Модальное окно плеера -->
    <div v-if="selectedVideo"
      class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 lg:p-8"
      @click.self="closePlayer">
      <div
        class="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden max-w-5xl w-full flex flex-col shadow-2xl">

        <!-- Шапка модального окна -->
        <div class="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div class="flex items-center gap-2 truncate pr-4">
            <Film class="w-5 h-5 text-indigo-400 flex-shrink-0" />
            <h2 class="text-base font-medium text-white truncate">{{ selectedVideo.name }}</h2>
          </div>
          <button @click="closePlayer"
            class="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition flex-shrink-0">
            <X class="w-6 h-6" />
          </button>
        </div>

        <!-- Контейнер видеоплеера -->
        <div class="bg-black aspect-video flex items-center justify-center">
          <video controls autoplay class="w-full h-full max-h-[70vh] object-contain"
            :src="`/api/videos/${selectedVideo.id}/stream`">
            Ваш браузер не поддерживает элемент <code>video</code>.
          </video>
        </div>

        <!-- Подвал модалки -->
        <div class="px-6 py-4 bg-slate-950/50 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            Путь: <span class="text-slate-200 font-mono">{{ selectedVideo.relativePath }}</span>
          </div>
          <div>
            Размер: <span class="text-slate-200 font-mono">{{ formatSize(selectedVideo.size) }}</span>
          </div>
        </div>

      </div>
    </div>

  </div>
</template>