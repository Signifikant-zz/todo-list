import { createApp } from 'vue'
import './style.css'
import App from './App.vue'

const app = createApp(App)

// HIER GLOBALE DIREKTIVEN REGISTRIEREN:
// Der erste Parameter 'focus' bestimmt den Namen im HTML -> v-focus
app.directive('focus', {
  mounted(el) {
    el.focus()
  }
})

app.mount('#app')
