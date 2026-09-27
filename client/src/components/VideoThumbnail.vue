<!-- client/src/components/VideoThumbnail.vue -->
<script setup>
import { ref, onMounted } from 'vue'
import { Play } from 'lucide-vue-next'

const props = defineProps({
  streamUrl: {
    type: String,
    required: true
  },
  alt: {
    type: String,
    default: 'Video thumbnail'
  }
})

const thumbnailDataUrl = ref(null)
const isLoading = ref(true)

const generateClientThumbnail = () => {
  const video = document.createElement('video')
  video.src = props.streamUrl
  video.crossOrigin = 'anonymous'
  video.muted = true
  video.preload = 'metadata'

  // Как только метаданные и первый кадр загружены
  video.onloadeddata = () => {
    // Небольшой сдвиг (например, 0.1 секунды), чтобы точно получить кадр
    video.currentTime = 0.1
  }

  video.onseeked = () => {
    try {
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth || 320
      canvas.height = video.videoHeight || 180

      const ctx = canvas.getContext('2d')
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

      thumbnailDataUrl.value = canvas.toDataURL('image/jpeg', 0.7)
    } catch (e) {
      console.warn('Не удалось сгенерировать превью на клиенте:', e)
    } finally {
      isLoading.value = false
      // Очищаем ресурсы видеоэлемента
      video.removeAttribute('src')
      video.load()
    }
  }

  video.onerror = () => {
    isLoading.value = false
  }
}

onMounted(() => {
  generateClientThumbnail()
})
</script>

<template>
  <div class="relative w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden">
    <!-- Сгенерированное в памяти превью -->
    <img 
      v-if="thumbnailDataUrl" 
      :src="thumbnailDataUrl" 
      :alt="alt"
      class="w-full h-full object-cover group-hover:scale-105 transition duration-300"
    />

    <!-- Заглушка во время рендеринга кадра или ошибки -->
    <div v-else class="flex flex-col items-center gap-2 text-slate-600 group-hover:text-indigo-400 transition duration-200">
      <Play class="w-10 h-10 group-hover:scale-110 transition duration-200" />
    </div>
  </div>
</template>