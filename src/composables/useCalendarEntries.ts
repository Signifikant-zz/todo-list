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

// Laden
const saved = localStorage.getItem('calendar-entries')
if (saved) {
  const parsed = JSON.parse(saved)
  entries.value = parsed.map((e: any) => ({
    ...e,
    start: new Date(e.start),
    end: new Date(e.end)
  }))
}

// automatisches speichern
watch(entries, () => {
  localStorage.setItem('calendar-entries', JSON.stringify(entries.value))
}, { deep: true })

export function useCalendarEntries() {
  const addEntry = (entry: Omit<CalendarEntry, 'id'>) => {
    entries.value.push({ ...entry, id: Date.now().toString() })
  }

  const updateEntry = (id: string, updates: Partial<CalendarEntry>) => {
    const index = entries.value.findIndex(e => e.id === id)
    if (index !== -1) {
      // Wir nehmen das alte Objekt (entries.value[index])
      // und mergen die Updates drüber.
      // Mit "as CalendarEntry" bestätigen wir, dass das Ergebnis wieder vollständig ist.
      entries.value[index] = {
        ...entries.value[index],
        ...updates
      } as CalendarEntry
    }
  }

  return { entries, addEntry, updateEntry }
}
