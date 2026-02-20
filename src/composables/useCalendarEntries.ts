import { ref, watch } from 'vue'

export interface CalendarEntry {
  id: string
  title: string
  // Datumsangaben (rein für den Tag, Zeitanteil wird ignoriert)
  startDate: Date
  endDate: Date
  // Optionale Uhrzeiten
  startTime?: string; // Format "HH:mm"
  endTime?: string;   // Format "HH:mm"
  isFullDay: boolean;
  isDone: boolean;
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
    const newEntry = {
      ...entry,
      id: crypto.randomUUID()
    }
    entries.value.push(newEntry)
    return newEntry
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

  const deleteEntry = (id: string) => {
    entries.value = entries.value.filter(e => e.id !== id)
  }

  const toggleDone = (id: string) => {
    const entry = entries.value.find(e => e.id === id)
    if (entry) entry.isDone = !entry.isDone
  }

  return {
    entries,
    addEntry,
    updateEntry,
    deleteEntry,
    toggleDone
  }
}
