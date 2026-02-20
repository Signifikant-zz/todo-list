<template>
  <div v-if="isOpen" class="modal-overlay" @click.self="close">
    <div class="modal-card">
      <h2>{{ editData?.id ? 'Termin bearbeiten' : 'Neuer Termin' }}</h2>

      <div v-if="editData" class="form-body">

        <div class="form-row">
          <label>Datum</label>
          <DatePicker
              v-model.range="dateRange"
              :columns="1"
              :popover="{ visibility: 'click' }"
          >
            <template #default="{ inputValue, inputEvents }">
              <div class="datepicker-trigger-box" v-on="inputEvents.start">
                <span class="date-text">{{ inputValue.start }}</span>
                <span v-if="dateRange.start.getTime() !== dateRange.end.getTime()" class="date-separator">→</span>
                <span v-if="dateRange.start.getTime() !== dateRange.end.getTime()" class="date-text">{{ inputValue.end }}</span>
                <div class="click-filler"></div>
              </div>
            </template>
          </DatePicker>
        </div>

        <div class="form-row time-row">
          <div
              class="field"
              :class="{ 'is-locked': isMultiDay }"
          >
            <label>Ganztägig</label>
            <div class="input-wrapper">
              <div class="toggle-switch">
                <input
                    type="checkbox"
                    v-model="editData.isFullDay"
                    id="fullDayToggle"
                    @change="toggleFullDay"
                    :disabled="isMultiDay"
                />
                <label for="fullDayToggle"></label>
              </div>
            </div>
          </div>

          <div
              class="field time-inputs"
              :class="{ 'is-locked': editData.isFullDay || isMultiDay }"
          >
            <label>Uhrzeit</label>
            <div
                class="input-wrapper"
            >
              <div class="time-group" :class="{ 'is-disabled': editData.isFullDay || isMultiDay }">
                <input
                    type="time"
                    v-model="editData.startTime"
                    :disabled="editData.isFullDay || isMultiDay"
                    @input="onStartTimeInput"
                    class="time-field"
                />
                <span class="sep">-</span>
                <input
                    type="time"
                    v-model="editData.endTime"
                    :disabled="editData.isFullDay || isMultiDay || !editData.startTime"
                    class="time-field"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="form-row">
          <input
              ref="titleInputRef"
              v-model="editData!.title"
              placeholder="Titel hinzufügen..."
              class="title-input"
              :class="{ 'title-error': hasTitleError }"
              @input="onTitleInput"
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
        <button class="cancel-btn" @click="closeAndResetError">Abbrechen</button>
        <button class="save-btn" @click="save">Speichern</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  useTemplateRef,
  onMounted
} from 'vue'

import { DatePicker }         from 'v-calendar';

import { useCalendarModal }   from '@/composables/useCalendarModal'
import { useCalendarEntries } from '@/composables/useCalendarEntries'
import { useTodoStore }       from '@/composables/useTodoStore'
import { useContextMenu }     from '@/composables/useContextMenu'

const {
  isOpen,
  editData,
  close
}                             = useCalendarModal()

const {
  addEntry,
  updateEntry
}                             = useCalendarEntries()

const { openContextMenu }     = useContextMenu()
const todoStore               = useTodoStore()
const nativePicker            = useTemplateRef<HTMLInputElement>('nativePicker')

const titleInputRef           = useTemplateRef<HTMLInputElement>('titleInputRef')
const hasTitleError           = ref(false)

const STORAGE_KEY             = 'calendar-available-colors'
const defaultList             = [
  'var(--calendar-color-1)',
  'var(--calendar-color-2)',
  'var(--calendar-color-3)',
  'var(--calendar-color-4)',
  'var(--calendar-color-5)',
  'var(--calendar-color-6)',
  'var(--calendar-color-7)',
  'var(--calendar-color-8)'
]
const allColors = ref<string[]>([])

const saveColors = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(allColors.value))

const triggerColorPicker = () => {
  if (nativePicker.value) {
    nativePicker.value.click()
  }
}

const addNewColor = (e: Event) => {
  const val = (e.target as HTMLInputElement).value
  if (!allColors.value.includes(val)) {
    allColors.value.push(val)
    saveColors()
  }
  editData.value!.color = val
}

const openColorMenu = (e: MouseEvent, color: string) => {
  openContextMenu(e, [
    {
      label: 'Farbe entfernen',
      variant: 'danger',
      disabled: allColors.value.length <= 1,
      action: () => {
        allColors.value = allColors.value.filter(c => c !== color)
        saveColors()
        if (editData.value?.color === color) {
          editData.value.color = allColors.value[0]
        }
      }
    }
  ])
}

const availableLists = computed(() => todoStore.lists.value)
const availableTodos = computed(() => {
  if (!editData.value?.listId) return []
  const list = availableLists.value.find(l => l.id === editData.value?.listId)
  return list ? list.todos : []
})

const save = () => {
  if (!editData.value?.title || editData.value.title.trim() === '') {
    hasTitleError.value = true;
    if (titleInputRef.value) titleInputRef.value.focus();
    return;
  }

  const startDate = editData.value.startDate ? new Date(editData.value.startDate) : new Date();
  const endDate = editData.value.endDate ? new Date(editData.value.endDate) : startDate;

  // Erstelle eine saubere Kopie des Objekts
  const entryToSave = {
    ...editData.value,
    startDate: startDate,
    endDate: endDate,
    title: editData.value.title.trim()
  };

  // Speichere die Kopie statt des reaktiven editData
  if (entryToSave.id) {
    updateEntry(entryToSave.id as string, entryToSave as any);
  } else {
    addEntry(entryToSave as any);
  }

  close();
};

const onTitleInput = () => {
  if (hasTitleError.value) {
    hasTitleError.value = false
  }
}

const closeAndResetError = () => {
  hasTitleError.value = false
  close()
}

const dateRange = computed({
  get: () => ({
    start: editData.value?.startDate || new Date(),
    end: editData.value?.endDate || new Date()
  }),
  set: (val: any) => {
    if (editData.value && val) {
      editData.value.startDate = val.start
      editData.value.endDate = val.end
    }
  }
})

const onStartTimeInput = () => {
  if (editData.value?.startTime && !editData.value.endTime) {
    editData.value.endTime = editData.value.startTime
  }
}

const toggleFullDay = () => {
  if (editData.value?.isFullDay) {
    editData.value.startTime = undefined
    editData.value.endTime = undefined
  }
}

const isMultiDay = computed(() => {
  if (!editData.value?.startDate || !editData.value?.endDate) return false
  const s = new Date(editData.value.startDate).setHours(0,0,0,0)
  const e = new Date(editData.value.endDate).setHours(0,0,0,0)
  return s !== e
})

watch(isMultiDay, (newVal) => {
  if (newVal && editData.value) {
    editData.value.isFullDay = true
    toggleFullDay()
  }
})

onMounted(() => {
  const saved = localStorage.getItem(STORAGE_KEY)
  allColors.value = saved ? JSON.parse(saved) : defaultList
})
</script>

<style scoped>
/* --- 1. BASIS LAYOUT --- */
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

.form-body {
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
}

/* --- 2. FORMULAR ELEMENTE --- */
.title-input {
  width: 100%;
  padding: 8px 0;
  border: none;
  border-bottom: 1px solid var(--border-color);
  font-size: 1.1rem;
  color: var(--text-main);
  outline: none;
  background: transparent;
  transition: border-color 0.2s ease;
}

.title-input:focus {
  border-bottom-color: var(--primary);
}

.title-input.title-error {
  border-bottom-color: var(--color-danger);
}

.form-row.vertical {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

label {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--text-muted);
}

.app-select {
  padding: 8px;
  border-radius: 4px;
  border: 1px solid var(--border-color);
  background: var(--bg-sidebar);
  color: var(--text-main);
  font-size: 0.9rem;
  width: 100%;
  cursor: pointer;
}
.app-select:disabled {
  cursor: default;
}

.app-select:focus {
  border-color: var(--primary);
  outline: none;
}

/* --- 3. DATUM & ZEIT --- */
.datepicker-trigger-box {
  display: flex;
  align-items: center;
  background: var(--bg-sidebar);
  border: 1px solid var(--border-color);
  padding: 10px 14px;
  border-radius: var(--radius);
  cursor: pointer;
  min-height: 42px;
  transition: border-color 0.2s;
}

.datepicker-trigger-box:hover {
  border-color: var(--primary);
}

.date-text {
  font-size: 0.95rem;
  color: var(--text-main);
}

.date-separator {
  margin: 0 8px;
  color: var(--text-muted);
}

.click-filler {
  flex: 1;
  height: 100%;
}

.time-row {
  display: flex;
  justify-content: space-between;
  gap: 20px;
}

.input-wrapper {
  display: flex;
  align-items: center;
  min-height: 42px;
}

.time-group {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--bg-sidebar);
  padding: 4px 10px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius);
  transition: opacity 0.2s;
}

.time-group.is-disabled {
  opacity: 0.4;
  background: var(--bg-main);
  cursor: not-allowed;
}

.time-field {
  border: none !important;
  background: transparent !important;
  color: var(--text-main);
  font-family: inherit;
  font-size: 0.9rem;
  padding: 4px 0;
  width: 75px;
  outline: none;
  cursor: pointer;
}

/* --- 4. MODERN SWITCH --- */
.toggle-switch {
  position: relative;
  width: 40px;
  height: 20px;
}

.toggle-switch input {
  display: none;
}

.toggle-switch label {
  position: absolute;
  cursor: pointer;
  inset: 0;
  background-color: #cbd5e1;
  transition: 0.3s;
  border-radius: 20px;
}

.toggle-switch label:before {
  position: absolute;
  content: "";
  height: 14px;
  width: 14px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: 0.3s;
  border-radius: 50%;
}

.toggle-switch input:checked + label {
  background-color: var(--primary);
}

.toggle-switch input:checked + label:before {
  transform: translateX(20px);
}

.field.is-locked {
  opacity: 0.6;
}

/* --- 5. FARBEN & AKTIONEN --- */
.color-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  margin-top: 8px;
  align-items: center;
}

.color-dot-outer {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border: 2px solid transparent;
  border-radius: 50%;
  transition: border-color 0.2s ease;
}

.color-dot-outer.active {
  border-color: var(--primary);
}

.color-dot {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  padding: 0;
}

.add-color-btn {
  position: relative;
  width: 26px;
  height: 26px;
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
  transform: translateX(0.5px);
}

.hidden-picker {
  position: absolute;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  pointer-events: none;
  left: 0;
  top: 0;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

button {
  padding: 10px 20px;
  border-radius: var(--radius);
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s ease;
}

.cancel-btn {
  background: transparent;
  border: 1px solid var(--border-color);
  color: var(--text-muted);
}

.cancel-btn:hover {
  background: var(--bg-sidebar);
  border-color: #cbd5e1;
  color: var(--text-main);
}

.save-btn {
  background: var(--primary);
  color: white;
  border: none;
  opacity: 0.9;
}

.save-btn:hover {
  opacity: 1;
  filter: brightness(1.05);
}
</style>
