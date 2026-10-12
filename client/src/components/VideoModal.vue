<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { X, Clock3, HardDrive, FolderOpen, Save, CheckCircle2 } from 'lucide-vue-next'
import { fetchProgress, saveProgress, streamUrl } from '@/services/api'

const props = defineProps({
  video: { type: Object, default: null },
})

const emit = defineEmits(['close'])
const player = ref(null)
const restoredProgress = ref(0)
const progressLoaded = ref(false)
const completed = ref(false)
let saveTimer = null

function formatBytes(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 'Неизвестно'
  const units = ['Б', 'КБ', 'МБ', 'ГБ', 'ТБ']
  const index = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1)
  return `${(value / Math.pow(1024, index)).toFixed(index === 0 ? 0 : 1)} ${units[index]}`
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '—'
  const total = Math.round(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
}

async function restoreProgress() {
  if (!props.video?.id) return
  try {
    const data = await fetchProgress(props.video.id)
    restoredProgress.value = Number(data.progress_seconds) || 0
    completed.value = Boolean(data.is_completed)
  } catch {
    restoredProgress.value = 0
    completed.value = false
  } finally {
    progressLoaded.value = true
  }
}

function applyRestoredProgress() {
  const media = player.value
  if (!media || !progressLoaded.value || restoredProgress.value <= 0) return
  const desired = restoredProgress.value
  const set = () => {
    if (Number.isFinite(media.duration) && desired < media.duration - 2) media.currentTime = desired
  }
  if (media.readyState >= 1) set()
  else media.addEventListener('loadedmetadata', set, { once: true })
}

function scheduleSave() {
  if (!props.video?.id || !player.value) return
  clearTimeout(saveTimer)
  saveTimer = setTimeout(async () => {
    try {
      const media = player.value
      if (!media) return
      completed.value = media.duration > 0 && media.currentTime >= media.duration - 3
      await saveProgress(props.video.id, Math.floor(media.currentTime), completed.value)
    } catch {
      // История просмотров не должна ломать просмотр видео.
    }
  }, 1200)
}

function close() {
  clearTimeout(saveTimer)
  emit('close')
}

function onKeydown(event) {
  if (event.key === 'Escape') close()
}

watch(() => props.video?.id, async () => {
  progressLoaded.value = false
  await restoreProgress()
  applyRestoredProgress()
})

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)
  await restoreProgress()
  applyRestoredProgress()
})

onUnmounted(() => {
  clearTimeout(saveTimer)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div v-if="video" class="modal-backdrop" @click.self="close">
    <section class="video-modal" role="dialog" aria-modal="true">
      <div class="modal-head">
        <div>
          <div class="eyebrow">Просмотр</div>
          <h2>{{ video.displayName || video.name }}</h2>
        </div>
        <button class="close-btn" title="Закрыть" @click="close"><X :size="20" /></button>
      </div>

      <div class="player-wrap">
        <video
          ref="player"
          :src="streamUrl(video.id)"
          class="main-player"
          controls
          playsinline
          preload="metadata"
          @timeupdate="scheduleSave"
          @pause="scheduleSave"
          @ended="scheduleSave"
          @loadedmetadata="applyRestoredProgress"
        />
      </div>

      <div class="modal-info">
        <div class="info-chip"><HardDrive :size="16" /> {{ formatBytes(video.size) }}</div>
        <div class="info-chip"><Clock3 :size="16" /> {{ formatDuration(player?.duration) }}</div>
        <div v-if="video.relativePath" class="info-chip path-chip"><FolderOpen :size="16" /> <span :title="video.relativePath">{{ video.relativePath }}</span></div>
        <div v-if="completed" class="info-chip success-chip"><CheckCircle2 :size="16" /> Просмотрено</div>
      </div>

      <div v-if="restoredProgress > 0 && !completed" class="resume-note">
        <Save :size="15" /> Продолжение с {{ formatDuration(restoredProgress) }}. Прогресс сохраняется автоматически.
      </div>
    </section>
  </div>
</template>
