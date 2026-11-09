import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { RouterView } from 'vue-router'
import router from './router'
import './styles.css'

createApp(RouterView).use(createPinia()).use(router).mount('#app')
