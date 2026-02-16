import { ref, watch } from 'vue'

export interface CalendarEntry {
  id: string
  title: string
  start: Date
  end: Date
  color: string
  listId?: string
  todoId?: string
}

const entries = ref<CalendarEntry[]>([])

// Laden aus LocalStorage
const saved = localStorage.getItem('ui-calendar-entries')
if (saved) {
  entries.value = JSON.parse(saved).map((e: any) => ({
    ...e,
    start: new Date(e.start),
    end: new Date(e.end)
  }))
}

// Automatisches Speichern bei änderung
watch(entries, (newVal) => {
  localStorage.setItem('ui-calendar-entries', JSON.stringify(newVal))
}, { deep: true })

export function useCalendarEntries() {
  const addEntry = (entry: CalendarEntry) => {
    entries.value.push(entry)
  }

  return {
    entries,
    addEntry
  }
}
