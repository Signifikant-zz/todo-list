import { ref } from 'vue'
import type { CalendarEntry } from './useCalendarEntries'

const isOpen = ref(false)
const editData = ref<Partial<CalendarEntry> | null>(null)

export function useCalendarModal() {

  const openForNew = (range: { start: Date; end: Date }) => {
    const STORAGE_KEY = 'calendar-available-colors'
    const saved = localStorage.getItem(STORAGE_KEY)
    const currentColors = saved ? JSON.parse(saved) : ['var(--calendar-color-1)']

    editData.value = {
      title: '',
      startDate: range.start,
      endDate: range.end,
      startTime: undefined,
      endTime: undefined,
      isFullDay: false,
      isDone: false,
      color: currentColors[0]
    }
    isOpen.value = true
  }

  const openForEdit = (entry: CalendarEntry) => {
    editData.value = {
      id: entry.id,
      title: entry.title,
      startDate: new Date(entry.startDate),
      endDate: new Date(entry.endDate),
      startTime: entry.startTime,
      endTime: entry.endTime,
      isFullDay: entry.isFullDay,
      isDone: entry.isDone,
      color: entry.color,
      listId: entry.listId,
      todoId: entry.todoId
    }
    isOpen.value = true
  }

  const close = () => {
    isOpen.value = false
    editData.value = null
  }

  return {
    isOpen,
    editData,
    openForNew,
    openForEdit,
    close
  }
}
