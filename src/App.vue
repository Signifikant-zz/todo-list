<template>
  <div class="app" :style="appStyle">
    <header class="header">
      <h1>Todo Dashboard</h1>
    </header>

    <div class="layout" ref="layoutRef">
      <section class="lists-panel">
<!--        <div class="panel-content">Listen ({{ Math.round(listsWidth) }}px)</div>-->
        <SidebarLists />
      </section>

      <div
          class="resizer"
          :class="{ 'is-resizing': isResizing && resizeTarget === 'lists' }"
          @mousedown="startResize($event, 'lists')"
      ></div>

      <main class="todos-panel">
<!--        <div class="panel-content">Todos ({{ Math.round(todosWidth) }}px)</div>-->
        <TodoPanel />
      </main>

      <div
          class="resizer"
          :class="{ 'is-resizing': isResizing && resizeTarget === 'todos' }"
          @mousedown="startResize($event, 'todos')"
      ></div>

      <section class="calendar-panel">
        <div class="panel-content">
          <Calendar />
        </div>
      </section>
    </div>

    <UndoToast/>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, useTemplateRef } from 'vue'
import type { CSSProperties } from 'vue'

import SidebarLists           from '@/components/SidebarLists.vue'
import TodoPanel              from '@/components/TodoPanel.vue'
import UndoToast              from '@/components/UndoToast.vue'
import Calendar        from '@/components/Calendar.vue'

// --- KONSTANTEN ---
const LIMITS = {
  lists: { min: 200, max: 500 },
  todos: { min: 300, max: 1400 },
  calendar: { min: 200, max: 800 },
}
const RESIZER_TOTAL_WIDTH = 16

// --- STATE ---
// Aktuelle Breiten (reagieren auf User und Fenstergröße)
const listsWidth = ref(280)
const todosWidth = ref(400)

// Wunsch-Breiten (Ankerpunkte: Was der User eingestellt hat)
const preferredListsWidth = ref(280)
const preferredTodosWidth = ref(400)

const isResizing = ref(false)
const resizeTarget = ref<'lists' | 'todos' | ''>('')

// Vue 3.5 Template Ref
const layoutEl = useTemplateRef<HTMLElement>('layoutRef')

let startX = 0
let startWidthLists = 0
let startWidthTodos = 0
let observer: ResizeObserver | null = null

// --- HELPER ---

const saveToLocalStorage = () => {
  localStorage.setItem('listsWidth', listsWidth.value.toString())
  localStorage.setItem('todosWidth', todosWidth.value.toString())
}

// --- RESIZE LOGIK (HANDLES) ---

const startResize = (e: MouseEvent, target: 'lists' | 'todos') => {
  isResizing.value = true
  resizeTarget.value = target
  startX = e.clientX

  // Wir speichern die aktuellen Werte als Startpunkt für die Berechnung
  startWidthLists = listsWidth.value
  startWidthTodos = todosWidth.value

  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseup', stopResize)
  document.body.style.userSelect = 'none'
}

const onMouseMove = (e: MouseEvent) => {
  if (!isResizing.value) return
  const deltaX = e.clientX - startX

  if (resizeTarget.value === 'lists') {
    // 1. Berechne die neue Wunschbreite für links
    let newLists = startWidthLists + deltaX

    // 2. Begrenze links durch seine eigenen Limits
    newLists = Math.max(LIMITS.lists.min, Math.min(LIMITS.lists.max, newLists))

    // 3. Berechne, was für die Mitte übrig bleibt (Gesamtsumme minus neues Links)
    const combined = startWidthLists + startWidthTodos
    let newTodos = combined - newLists

    // 4. Falls Mitte zu klein wird, korrigiere beides
    if (newTodos < LIMITS.todos.min) {
      newTodos = LIMITS.todos.min
      newLists = combined - newTodos
    }

    // 5. Zuweisen
    listsWidth.value = newLists
    todosWidth.value = newTodos

  } else if (resizeTarget.value === 'todos') {
    // Rechter Handle: Einfaches Clamp
    const layoutWidth = layoutEl.value?.clientWidth || window.innerWidth
    const maxForTodos = layoutWidth - listsWidth.value - LIMITS.calendar.min - RESIZER_TOTAL_WIDTH

    const finalMax = Math.min(LIMITS.todos.max, maxForTodos)
    todosWidth.value = Math.max(LIMITS.todos.min, Math.min(finalMax, startWidthTodos + deltaX))
  }
}

const stopResize = () => {
  if (!isResizing.value) return

  isResizing.value = false
  resizeTarget.value = ''

  // Nach dem Loslassen: Die aktuelle Breite als neuen Wunsch-Wert merken
  preferredListsWidth.value = listsWidth.value
  preferredTodosWidth.value = todosWidth.value

  saveToLocalStorage()

  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('mouseup', stopResize)
  document.body.style.userSelect = ''
}

// --- DYNAMISCHES LAYOUT (WINDOW RESIZE) ---

onMounted(() => {
  // 1. Initial aus Speicher laden
  const savedL = localStorage.getItem('listsWidth')
  const savedT = localStorage.getItem('todosWidth')

  if (savedL) {
    const val = Number(savedL)
    listsWidth.value = val
    preferredListsWidth.value = val
  }
  if (savedT) {
    const val = Number(savedT)
    todosWidth.value = val
    preferredTodosWidth.value = val
  }

  // 2. Observer für das "Atmen" des Layouts
  observer = new ResizeObserver((entries) => {
    if (isResizing.value || !entries[0]) return

    const containerWidth = entries[0].contentRect.width
    const availableForBoth = containerWidth - LIMITS.calendar.min - RESIZER_TOTAL_WIDTH

    // Lists versuchen, wieder auf Wunsch-Breite zu gehen
    let nextListsWidth = Math.min(preferredListsWidth.value, availableForBoth - LIMITS.todos.min)
    nextListsWidth = Math.max(LIMITS.lists.min, nextListsWidth)

    // Todos versuchen, wieder auf Wunsch-Breite zu gehen
    let nextTodosWidth = Math.min(preferredTodosWidth.value, availableForBoth - nextListsWidth)
    nextTodosWidth = Math.max(LIMITS.todos.min, nextTodosWidth)

    listsWidth.value = nextListsWidth
    todosWidth.value = nextTodosWidth
  })

  if (layoutEl.value) {
    observer.observe(layoutEl.value)
  }
})

onUnmounted(() => {
  observer?.disconnect()
  // Sicherheitshalber Listener entfernen
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('mouseup', stopResize)
})

// --- COMPUTED STYLES ---

const appStyle = computed<CSSProperties>(() => ({
  '--lists-width': `${listsWidth.value}px`,
  '--todos-width': `${todosWidth.value}px`,

  '--lists-max-width': `${LIMITS.lists.max}px`,
  '--todos-max-width': `${LIMITS.todos.max}px`,
  '--calendar-min-width': `${LIMITS.calendar.min}px`
}))
</script>

<style scoped>

.app {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg-main);
}

.header {
  flex: 0 0 auto;
  background: var(--primary);
  color: var(--bg-sidebar);
  padding: var(--spacing-l) var(--spacing-m);
}

.layout {
  display: flex;
  width: 100%;
  height: 100%;
  overflow-x: auto; /* Notfall-Scrollbalken, wenn Fenster < 716px */
  flex: 1;
}

.lists-panel {
  width: var(--lists-width);
  flex: 0 0 var(--lists-width);
  min-width: 200px;
  background: var(--bg-sidebar);
  border-right: 1px solid;
  border-color: var(--border-color);
}

.todos-panel {
  width: var(--todos-width);
  flex: 0 0 var(--todos-width);
  min-width: 300px;
  background: var(--bg-main);
}

.calendar-panel {
  flex: 1; /* Kalender nimmt den Rest */
  min-width: 200px;
  background: var(--bg-context);
  border-left: 1px solid;
  border-color: var(--border-color);
}

.panel-content {
  padding: 1rem;
  white-space: nowrap;
}

.lists-panel, .todos-panel {
  transition: width 0.1s ease-out;
}

.layout:has(.is-resizing) .lists-panel,
.layout:has(.is-resizing) .todos-panel {
  transition: none;
}

.resizer {
  flex: 0 0 8px;
  cursor: col-resize;
  width: 8px;
  background: var(--bg2);
  transition: background 0.2s;
  z-index: 10;
}

.resizer:hover, .resizer.is-resizing {
  background: var(--resizer-hover-color);
  border-left: 1px solid #dedede;
}

</style>
