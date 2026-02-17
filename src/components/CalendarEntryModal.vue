<template>
  <div v-if="isOpen" class="modal-overlay" @click.self="close">
    <div class="modal-card">
      <h2>{{ editData?.id ? 'Termin bearbeiten' : 'Neuer Termin' }}</h2>

      <div class="form-body">
        <div class="form-row">
          <input
              v-model="editData!.title"
              placeholder="Titel hinzufügen..."
              class="title-input"
          />
        </div>

        <div class="form-row vertical">
          <div class="field">
            <label>Verknüpfte Liste</label>
            <select
                v-model="editData!.listId"
                @change="editData!.todoId = undefined"
                :disabled="availableLists.length === 0"
                class="app-select"
            >
              <option :value="undefined">
                {{ availableLists.length === 0 ? 'Keine Listen vorhanden' : 'Keine Verknüpfung' }}
              </option>
              <option v-for="l in availableLists" :key="l.id" :value="l.id">{{ l.title }}</option>
            </select>
          </div>

          <div class="field">
            <label>Spezifische Aufgabe</label>
            <select
                v-model="editData!.todoId"
                :disabled="!editData?.listId || availableTodos.length === 0"
                class="app-select"
            >
              <option :value="undefined">
                {{ !editData?.listId ? '-- Zuerst Liste wählen --' : (availableTodos.length === 0 ? 'Diese Liste ist leer' : '-- Keine Aufgabe gewählt --') }}
              </option>
              <option v-for="t in availableTodos" :key="t.id" :value="t.id">{{ t.text }}</option>
            </select>
          </div>
        </div>

        <div class="form-row">
          <label>Farbe</label>
          <div class="color-grid">
            <div
                v-for="(color, index) in allColors"
                :key="index"
                class="color-dot-outer"
                :class="{ active: editData?.color === color }"
            >
              <button
                  class="color-dot"
                  :style="{ backgroundColor: color }"
                  @click="editData!.color = color"
                  @contextmenu.prevent="e => openColorMenu(e, color)"
              ></button>
            </div>

            <button class="add-color-btn" @click="triggerColorPicker">
              <span>+</span>
              <input
                  type="color"
                  ref="nativePicker"
                  class="hidden-picker"
                  @change="addNewColor"
              />
            </button>

          </div>
        </div>
      </div>

      <div class="actions">
        <button class="cancel-btn" @click="close">Abbrechen</button>
        <button class="save-btn" @click="save">Speichern</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, useTemplateRef, onMounted } from 'vue'
import { useCalendarModal } from '@/composables/useCalendarModal'
import { useCalendarEntries } from '@/composables/useCalendarEntries'
import { useTodoStore } from '@/composables/useTodoStore'
import { useContextMenu } from '@/composables/useContextMenu'

const { isOpen, editData, close } = useCalendarModal()
const { addEntry, updateEntry } = useCalendarEntries()
const { openContextMenu } = useContextMenu()
const todoStore = useTodoStore()
const nativePicker = useTemplateRef<HTMLInputElement>('nativePicker')

const STORAGE_KEY = 'calendar-available-colors'
const defaultList = ['#bae6fd', '#bbf7d0', '#fecdd3', '#fef3c7', '#e9d5ff', '#3b82f6', '#10b981', '#ef4444']
const allColors = ref<string[]>([])

onMounted(() => {
  const saved = localStorage.getItem(STORAGE_KEY)
  allColors.value = saved ? JSON.parse(saved) : defaultList
})

const saveColors = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(allColors.value))

const triggerColorPicker = () => {
  if (nativePicker.value) {
    // Wir verzichten auf die manuelle Positionierung per JS,
    // da dies oft zu Fehlberechnungen führt.
    nativePicker.value.click()
  }
}

const addNewColor = (e: Event) => {
  const val = (e.target as HTMLInputElement).value
  // Da @change genutzt wird, feuert dies erst beim Bestätigen im Picker-Fenster
  if (!allColors.value.includes(val)) {
    allColors.value.push(val)
    saveColors()
  }
  editData.value!.color = val
}

const openColorMenu = (e: MouseEvent, color: string) => {
  openContextMenu(e, [
    { label: 'Farbe entfernen', variant: 'danger', action: () => {
        allColors.value = allColors.value.filter(c => c !== color)
        saveColors()
      }}
  ])
}

const availableLists = computed(() => todoStore.lists.value)
const availableTodos = computed(() => {
  if (!editData.value?.listId) return []
  const list = availableLists.value.find(l => l.id === editData.value?.listId)
  return list ? list.todos : []
})

const save = () => {
  if (!editData.value?.title) return
  editData.value.id ? updateEntry(editData.value.id as string, editData.value as any) : addEntry(editData.value as any)
  close()
}
</script>

<style scoped>
.modal-overlay {
  position: absolute;
  inset: 0;
  background-color: rgba(226, 232, 240, 0.4);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.modal-card {
  background: var(--bg-main);
  padding: 1.5rem;
  border-radius: var(--radius);
  width: 380px;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  box-shadow: 0 10px 25px rgba(0,0,0,0.05);
  border: 1px solid var(--border-color);
}

h2 {
  margin: 0;
  font-size: 1.1rem;
  color: var(--text-main);
  font-weight: 600;
  cursor: default;
}
.form-body { display: flex; flex-direction: column; gap: 1.2rem; }

/* Titel Input mit blauem Fokus */
.title-input {
  width: 100%; padding: 8px 0; border: none; border-bottom: 1px solid var(--border-color);
  font-size: 1.1rem; color: var(--text-main); outline: none; background: transparent;
  transition: border-color 0.2s ease;
}

.title-input:focus {
  border-bottom-color: var(--primary);
}

.form-row.vertical { display: flex; flex-direction: column; gap: 1rem; }
.field { display: flex; flex-direction: column; gap: 4px; }
label { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted); }

/* Select Styling */
.app-select {
  padding: 8px; border-radius: 4px; border: 1px solid var(--border-color);
  background: var(--bg-sidebar); color: var(--text-main); font-size: 0.9rem;
  width: 100%;
}

.app-select:focus {
  border-color: var(--primary);
  outline: none;
}

.color-grid { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; align-items: center; }

.color-dot-outer {
  width: 34px; height: 34px; display: grid; place-items: center;
  border: 2px solid transparent; border-radius: 50%;
  transition: border-color 0.2s ease;
}

.color-dot-outer.active { border-color: var(--primary); }

.color-dot { width: 24px; height: 24px; border-radius: 50%; border: none; cursor: pointer; padding: 0; }

/* Zentriertes Plus im Kreis */
.add-color-btn {
  position: relative;
  width: 26px; height: 26px;
  border-radius: 50%;
  border: 1px dashed var(--text-muted);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin-left: 5px;
  font-size: 1.1rem;
  line-height: 0;
}

.add-color-btn span {
  display: inline-block;
  transform: translateX(0.5px); /* Feinjustierung für optische Mitte */
}

.hidden-picker {
  position: absolute;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  pointer-events: none; /* Klick geht durch auf den Button, aber Picker-Dialog orientiert sich hier */
  left: 0;
  top: 0;
}

.actions { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem; }
button { padding: 10px 20px; border-radius: var(--radius); cursor: pointer; font-weight: 500; transition: all 0.2s ease; }

.cancel-btn { background: transparent; border: 1px solid var(--border-color); color: var(--text-muted); }
.cancel-btn:hover { background: var(--bg-sidebar); border-color: #cbd5e1; color: var(--text-main); }

.save-btn { background: var(--primary); color: white; border: none; opacity: 0.9; }
.save-btn:hover { opacity: 1; filter: brightness(1.05); }
</style>
