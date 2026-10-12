<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Play, FileVideo, AlertTriangle } from 'lucide-vue-next'
import { streamUrl } from '@/services/api'

const props = defineProps({
  video: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['open'])

const thumb = ref('')
const duration = ref(null)
const thumbError = ref(false)
const loading = ref(true)

let videoEl = null

const title = computed(() =>
  props.video.displayName ||
  props.video.name ||
  'Без названия'
)

function formatBytes(value) {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value <= 0
  ) {
    return 'Размер не указан'
  }

  const units = ['Б', 'КБ', 'МБ', 'ГБ', 'ТБ']
  const index = Math.min(
    Math.floor(Math.log(value) / Math.log(1024)),
    units.length - 1
  )

  return `${(
    value / Math.pow(1024, index)
  ).toFixed(index === 0 ? 0 : 1)} ${units[index]}`
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '—'
  }

  const total = Math.round(seconds)

  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60

  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  return `${m}:${String(s).padStart(2, '0')}`
}

function cleanupVideo() {
  if (!videoEl) return

  videoEl.pause()
  videoEl.removeAttribute('src')
  videoEl.load()

  videoEl.remove()
  videoEl = null
}

function failPreview() {
  loading.value = false
  thumbError.value = true
  cleanupVideo()
}

function captureFrame() {
  if (!videoEl) {
    failPreview()
    return
  }

  if (
    videoEl.videoWidth === 0 ||
    videoEl.videoHeight === 0
  ) {
    failPreview()
    return
  }

  const canvas = document.createElement('canvas')

  // Не создаём огромную картинку.
  // Максимальная ширина thumbnail — 640px.
  const maxWidth = 640

  const ratio = videoEl.videoHeight / videoEl.videoWidth

  const width = Math.min(videoEl.videoWidth, maxWidth)
  const height = Math.round(width * ratio)

  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')

  if (!context) {
    failPreview()
    return
  }

  try {
    context.drawImage(
      videoEl,
      0,
      0,
      width,
      height
    )

    thumb.value = canvas.toDataURL(
      'image/jpeg',
      0.78
    )

    loading.value = false
    thumbError.value = false

    cleanupVideo()
  } catch (error) {
    console.error(
      'Не удалось получить первый кадр:',
      error
    )

    failPreview()
  }
}

function onSeeked() {
  captureFrame()
}

function onLoadedData() {
  if (!videoEl) return

  if (videoEl.currentTime !== 0) {
    videoEl.currentTime = 0
    return
  }

  captureFrame()
}

function onLoadedMetadata() {
  if (!videoEl) return

  duration.value = Number.isFinite(videoEl.duration)
    ? videoEl.duration
    : null

  videoEl.currentTime = 0
}

function generateThumbnail() {
  cleanupVideo()

  loading.value = true
  thumbError.value = false

  videoEl = document.createElement('video')

  videoEl.muted = true
  videoEl.playsInline = true
  videoEl.preload = 'auto'

  videoEl.addEventListener(
    'loadedmetadata',
    onLoadedMetadata,
    { once: true }
  )

  videoEl.addEventListener(
    'loadeddata',
    onLoadedData,
    { once: true }
  )

  videoEl.addEventListener(
    'seeked',
    onSeeked,
    { once: true }
  )

  videoEl.addEventListener(
    'error',
    failPreview,
    { once: true }
  )

  videoEl.src = streamUrl(props.video.id)

  // Добавляем в DOM, чтобы браузер гарантированно
  // выполнял загрузку/декодирование.
  videoEl.style.position = 'fixed'
  videoEl.style.left = '-99999px'
  videoEl.style.top = '-99999px'
  videoEl.style.width = '1px'
  videoEl.style.height = '1px'
  videoEl.style.opacity = '0'
  videoEl.style.pointerEvents = 'none'

  document.body.appendChild(videoEl)

  videoEl.load()
}

onMounted(() => {
  generateThumbnail()
})

onUnmounted(() => {
  cleanupVideo()
})
</script>

<template>
  <article
    class="video-card"
    @click="emit('open', video)"
  >
    <div class="thumb-wrap">

      <img
        v-if="thumb"
        :src="thumb"
        :alt="title"
        class="thumb-image"
      />

      <div
        v-else
        class="thumb-fallback"
      >
        <AlertTriangle
          v-if="thumbError"
          :size="25"
        />

        <FileVideo
          v-else
          :size="30"
        />

        <span>
          {{
            thumbError
              ? 'Превью недоступно'
              : 'Загрузка кадра…'
          }}
        </span>
      </div>

      <div class="thumb-overlay">

        <span class="play-badge">
          <Play
            :size="16"
            fill="currentColor"
          />
        </span>

        <span
          v-if="duration !== null"
          class="duration-badge"
        >
          {{ formatDuration(duration) }}
        </span>

      </div>
    </div>

    <div class="video-card-body">

      <div
        class="video-title"
        :title="title"
      >
        {{ title }}
      </div>

      <div class="video-meta">
        <span>
          {{ formatBytes(video.size) }}
        </span>

        <span class="meta-dot">
          •
        </span>

        <span>
          {{ formatDuration(duration) }}
        </span>
      </div>

      <div
        v-if="video.relativePath"
        class="video-path"
        :title="video.relativePath"
      >
        {{ video.relativePath }}
      </div>

    </div>
  </article>
</template>