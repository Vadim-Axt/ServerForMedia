<script setup>
import { X, BookOpen } from 'lucide-vue-next'

defineEmits(['close'])
</script>

<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <section class="instruction-modal" role="dialog" aria-modal="true">
      <div class="modal-head">
        <div>
          <div class="eyebrow"><BookOpen :size="15" /> Инструкция</div>
          <h2>Описание работы сервера</h2>
        </div>
        <button class="close-btn" title="Закрыть" @click="$emit('close')"><X :size="20" /></button>
      </div>
      <div class="instruction-body">
        <img src="/instructions/guide-1.jpg" alt="Листок с описанием работы, страница 1" />
        <img src="/instructions/guide-2.jpg" alt="Листок с описанием работы, страница 2" />
      </div>
    </section>
  </div>
</template>
