<template>
  <div class="app" :style="appStyle">
    <header class="header">
      <h1>Todo Dashboard</h1>
    </header>

    <div class="layout" ref="layoutRef">
      <section class="lists-panel">
<!--        <div class="panel-content">Listen ({{ Math.round(listsWidth) }}px)</div>-->
        <TodoListsSitebar />
      </section>

      <div
          class="resizer"
          :class="{ 'is-resizing': isResizing && resizeTarget === 'lists' }"
          @mousedown="startResize($event, 'lists')"
      ></div>

      <main class="todos-panel">
<!--        <div class="panel-content">Todos ({{ Math.round(todosWidth) }}px)</div>-->
        <TodoItemsPanel />
      </main>

      <div
          class="resizer"
          :class="{ 'is-resizing': isResizing && resizeTarget === 'todos' }"
          @mousedown="startResize($event, 'todos')"
      ></div>

      <section class="calendar-panel" ref="calendarPanelRef">
        <div
            class="calendar-pane"
            :class="{ 'no-transition': isResizingCalendarH }"
            :style="isAgendaExpanded
              ? { height: `${calendarHeight}px`, flex: '0 0 auto' }
              : { height: `calc(100% - ${MIN_HEIGHT_AGENDA_COLLAPSED}px)`, flex: '0 0 auto' }"
        >
          <Calendar />
        </div>

        <div
            v-if="isAgendaExpanded"
            class="resizer-h"
            :class="{ 'is-resizing': isResizingCalendarH }"
            @mousedown="startResizeCalendarH"
        ></div>

        <section
            class="agenda-pane"
            :class="{ 'is-collapsed-pane': !isAgendaExpanded, 'no-transition': isResizingCalendarH }"
            :style="isAgendaExpanded
              ? { height: `calc(100% - ${calendarHeight}px - 8px)`, flex: '0 0 auto' }
              : { height: `${MIN_HEIGHT_AGENDA_COLLAPSED}px`, flex: '0 0 auto' }"
        >
          <Agenda />
        </section>

        <CalendarEntryModal />
      </section>
    </div>

    <UndoToast/>

  </div>
</template>

<script setup lang="ts">
import {
  ref,
  computed,
  onMounted,
  onUnmounted,
  useTemplateRef,
  watch
}                             from 'vue'
import type { CSSProperties } from 'vue'

import TodoListsSitebar           from '@/components/TodoListsSitebar.vue'
import TodoItemsPanel              from '@/components/TodoItemsPanel.vue'
import UndoToast              from '@/components/UndoToast.vue'
import Agenda                 from '@/components/Agenda.vue'
import Calendar               from '@/components/Calendar.vue'
import CalendarEntryModal     from '@/components/CalendarEntryModal.vue'

import { useCalendar }        from '@/composables/useCalendar'

// const calendarStore           = useCalendar()
// const isAgendaExpanded        = calendarStore.isAgendaExpanded
const { isAgendaExpanded }       = useCalendar()

// --- KONSTANTEN ---
const WIDTH_LIMITS = {
  lists: { min: 200, max: 500 },
  todos: { min: 300, max: 1400 },
  calendar: { min: 300, max: 800 },
}
const HEIGHT_LIMITS = {
  agenda: { min: 200 },
  calendar: { min: 300 },
}
const MIN_HEIGHT_AGENDA_COLLAPSED = 64
const RESIZER_TOTAL_WIDTH = 16

const calendarPanelRef = useTemplateRef<HTMLElement>('calendarPanelRef')

// --- STATE ---
// Aktuelle Breiten (reagieren auf User und Fenstergröße)
const listsWidth = ref(280)
const todosWidth = ref(400)

const calendarHeight = ref(450)
const isResizingCalendarH = ref(false)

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
    newLists = Math.max(WIDTH_LIMITS.lists.min, Math.min(WIDTH_LIMITS.lists.max, newLists))

    // 3. Berechne, was für die Mitte übrig bleibt (Gesamtsumme minus neues Links)
    const combined = startWidthLists + startWidthTodos
    let newTodos = combined - newLists

    // 4. Falls Mitte zu klein wird, korrigiere beides
    if (newTodos < WIDTH_LIMITS.todos.min) {
      newTodos = WIDTH_LIMITS.todos.min
      newLists = combined - newTodos
    }

    // 5. Zuweisen
    listsWidth.value = newLists
    todosWidth.value = newTodos

  } else if (resizeTarget.value === 'todos') {
    // Rechter Handle: Einfaches Clamp
    const layoutWidth = layoutEl.value?.clientWidth || window.innerWidth
    const maxForTodos = layoutWidth - listsWidth.value - WIDTH_LIMITS.calendar.min - RESIZER_TOTAL_WIDTH

    const finalMax = Math.min(WIDTH_LIMITS.todos.max, maxForTodos)
    todosWidth.value = Math.max(WIDTH_LIMITS.todos.min, Math.min(finalMax, startWidthTodos + deltaX))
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

// Calendar
const startResizeCalendarH = () => {
  isResizingCalendarH.value = true
  document.addEventListener('mousemove', onMouseMoveCalendarH)
  document.addEventListener('mouseup', stopResizeCalendarH)
  document.body.style.userSelect = 'none'
  document.body.style.cursor = 'row-resize'
}

const onMouseMoveCalendarH = (e: MouseEvent) => {
  if (!isResizingCalendarH.value || !calendarPanelRef.value) return

  const rect = calendarPanelRef.value.getBoundingClientRect()
  const currentTotalHeight = rect.height
  const resizerHeight = 8

  let newHeight = e.clientY - rect.top
  const maxHeight = currentTotalHeight - HEIGHT_LIMITS.agenda.min - resizerHeight

  calendarHeight.value = Math.min(Math.max(HEIGHT_LIMITS.calendar.min, newHeight), maxHeight)
}

const stopResizeCalendarH = () => {
  isResizingCalendarH.value = false
  localStorage.setItem('ui-calendar-height', calendarHeight.value.toString())
  document.removeEventListener('mousemove', onMouseMoveCalendarH)
  document.removeEventListener('mouseup', stopResizeCalendarH)
  document.body.style.userSelect = ''
  document.body.style.cursor = ''
}

watch(isAgendaExpanded, (expanded) => {
  if (expanded && calendarPanelRef.value) {
    const totalHeight = calendarPanelRef.value.clientHeight
    const minAgendaHeight = HEIGHT_LIMITS.agenda.min
    const maxAllowedCalendarHeight = totalHeight - minAgendaHeight - 8 // -8 für Resizer

    // Wenn der gespeicherte Wert die Agenda zu sehr quetscht
    if (calendarHeight.value > maxAllowedCalendarHeight) {
      calendarHeight.value = maxAllowedCalendarHeight
    }

    // Untergrenze prüfen (damit Kalender nicht zu klein ist)
    if (calendarHeight.value < HEIGHT_LIMITS.calendar.min) {
      calendarHeight.value = HEIGHT_LIMITS.calendar.min
    }
  }

  localStorage.setItem('agenda_expanded', isAgendaExpanded.value.toString())
})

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

  const savedCalendarHeight = localStorage.getItem('ui-calendar-height')
  if (savedCalendarHeight) {
    calendarHeight.value = Number(savedCalendarHeight)
  }

  // 2. Observer für das "Atmen" des Layouts
  observer = new ResizeObserver((entries) => {
    if (isResizing.value || !entries[0]) return

    const containerWidth = entries[0].contentRect.width
    const availableForBoth = containerWidth - WIDTH_LIMITS.calendar.min - RESIZER_TOTAL_WIDTH

    // Lists versuchen, wieder auf Wunsch-Breite zu gehen
    let nextListsWidth = Math.min(preferredListsWidth.value, availableForBoth - WIDTH_LIMITS.todos.min)
    nextListsWidth = Math.max(WIDTH_LIMITS.lists.min, nextListsWidth)

    // Todos versuchen, wieder auf Wunsch-Breite zu gehen
    let nextTodosWidth = Math.min(preferredTodosWidth.value, availableForBoth - nextListsWidth)
    nextTodosWidth = Math.max(WIDTH_LIMITS.todos.min, nextTodosWidth)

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

  '--lists-max-width': `${WIDTH_LIMITS.lists.max}px`,
  '--todos-max-width': `${WIDTH_LIMITS.todos.max}px`,
  '--calendar-min-width': `${WIDTH_LIMITS.calendar.min}px`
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
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 300px;
  background: var(--bg-context);
  border-left: 1px solid var(--border-color);
  overflow: hidden;
  padding: 0;
}

.agenda-pane {
  background: var(--bg-sidebar);
  border-top: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
}

.calendar-pane,
.agenda-pane {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  flex-grow: 0;
  min-height: 0;
  transition: height 0.5s ease, background-color 0.5s ease;
  position: relative;
  overflow: hidden;
}

.no-transition {
  transition: none !important;
}

.calendar-pane {
  padding: 0;
}

.resizer-h {
  flex: 0 0 8px;
  height: 8px;
  cursor: row-resize;
  background: var(--bg2);
  z-index: 20;
  position: relative;
}

.no-transition {
  transition: none !important;
}

.is-collapsed-pane {
  overflow: hidden;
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
  border-left: 1px solid var(--border-color);
}

.resizer-h:hover, .resizer-h.is-resizing {
  background: var(--resizer-hover-color);
  border-top: 1px solid var(--border-color);
}


</style>
