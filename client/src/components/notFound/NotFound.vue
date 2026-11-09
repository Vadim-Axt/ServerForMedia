<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

// Показываем путь, который не найден
const attemptedPath = computed(() => {
  const path = route.path
  return decodeURI(path).slice(0, 120) || '/'
})

// Возврат на предыдущую страницу, если есть история, иначе на главную
function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/')
  }
}
</script>



<template>
  <div class="notfound-page">
    <!-- Лёгкое свечение на фоне, как в hero-блоке -->
    <div class="glow glow-1" aria-hidden="true"></div>
    <div class="glow glow-2" aria-hidden="true"></div>

    <div class="notfound-card">
      <!-- Иконка в стиле brand-icon / empty-icon -->
      <div class="notfound-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none"
             stroke="currentColor" stroke-width="1.7"
             stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="7" />
          <line x1="16.5" y1="16.5" x2="21" y2="21" />
          <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
      </div>

      <!-- Код ошибки крупно, как hero h1 -->
      <h1 class="notfound-code">404</h1>

      <h2 class="notfound-title">Страница не найдена</h2>
      <p class="notfound-text">
        Похоже, такой адрес не существует или был перемещён.
        Проверьте ссылку или вернитесь на главную.
      </p>

      <!-- Путь, который пытались открыть -->
      <div class="path-chip">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none"
             stroke="currentColor" stroke-width="1.8"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 5" />
          <path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07L13 19" />
        </svg>
        <span>{{ attemptedPath }}</span>
      </div>

      <!-- Кнопки в стиле primary-btn / ghost-btn -->
      <div class="notfound-actions">
        <router-link to="/" class="primary-btn">
          На главную
        </router-link>
        <button class="ghost-btn" type="button" @click="goBack">
          Назад
        </button>
      </div>
    </div>
  </div>
</template>



<style scoped>
.notfound-page {
  position: relative;
  min-height: calc(100vh - 72px);
  display: grid;
  place-items: center;
  padding: 40px 20px 56px;
  overflow: hidden;
}

/* Мягкие фиолетовые свечения на фоне */
.glow {
  position: absolute;
  border-radius: 999px;
  filter: blur(90px);
  opacity: 0.35;
  pointer-events: none;
}
.glow-1 {
  width: 420px; height: 420px;
  top: -120px; left: -100px;
  background: #7c3aed;
}
.glow-2 {
  width: 360px; height: 360px;
  bottom: -140px; right: -80px;
  background: #a855f7;
  opacity: 0.25;
}

/* Карточка в стиле .empty-state / .video-card */
.notfound-card {
  position: relative;
  z-index: 1;
  width: min(560px, 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 44px 32px 38px;
  background: #18112c;
  border: 1px solid #2a1e4a;
  border-radius: 18px;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.55);
}

/* Иконка в стиле .empty-icon / .brand-icon */
.notfound-icon {
  width: 60px; height: 60px;
  display: grid; place-items: center;
  border-radius: 16px;
  background: linear-gradient(135deg, #7c3aed, #a855f7);
  color: #fff;
  box-shadow: 0 0 20px rgba(124, 58, 237, 0.4);
  margin-bottom: 18px;
}

/* Крупный код 404 — как .hero h1 */
.notfound-code {
  margin: 0;
  font-size: clamp(64px, 14vw, 104px);
  line-height: 1;
  letter-spacing: -0.06em;
  font-weight: 800;
  background: linear-gradient(135deg, #f3f0fa 20%, #a78bfa 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

/* Заголовок — как .empty-state h2 */
.notfound-title {
  margin: 10px 0 8px;
  font-size: 22px;
  letter-spacing: -0.02em;
  color: #f3f0fa;
}

/* Описание — как .empty-state p */
.notfound-text {
  margin: 0 0 18px;
  max-width: 420px;
  color: #9a8eb7;
  font-size: 14px;
  line-height: 1.55;
}

/* Чип с путём — как .info-chip / .path-chip */
.path-chip {
  display: flex;
  align-items: center;
  gap: 7px;
  max-width: 100%;
  padding: 8px 11px;
  border: 1px solid #2d204d;
  background: #130d24;
  border-radius: 9px;
  color: #a497c2;
  font-size: 12px;
  margin-bottom: 22px;
}
.path-chip span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.path-chip svg {
  flex-shrink: 0;
  color: #a78bfa;
}

/* Кнопки — .primary-btn и .ghost-btn */
.notfound-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}
.primary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 18px;
  border-radius: 10px;
  color: #fff;
  background: #7c3aed;
  font-weight: 650;
  font-size: 14px;
  text-decoration: none;
  transition: background 0.15s ease, box-shadow 0.15s ease;
}
.primary-btn:hover {
  background: #6d28d9;
  box-shadow: 0 0 14px rgba(124, 58, 237, 0.5);
}
.ghost-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 10px;
  border: 1px solid #2e214d;
  background: #1a132e;
  color: #e2dbf0;
  font-weight: 600;
  font-size: 14px;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.ghost-btn:hover {
  background: #281d45;
  border-color: #4a3675;
  color: #fff;
}

/* Адаптив под брейкпоинты из styles.css */
@media (max-width: 560px) {
  .notfound-page { padding: 24px 12px 40px; }
  .notfound-card { padding: 32px 20px 28px; border-radius: 14px; }
  .notfound-title { font-size: 20px; }
  .notfound-actions { width: 100%; }
  .notfound-actions .primary-btn,
  .notfound-actions .ghost-btn { flex: 1 1 100%; }
}
</style>