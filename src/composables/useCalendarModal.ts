import { ref } from 'vue'
import type { CalendarEntry } from './useCalendarEntries'

const isOpen = ref(false)
const editData = ref<Partial<CalendarEntry> | null>(null)

export function useCalendarModal() {
  const openForNew = (range: { start: Date; end: Date }) => {
    editData.value = {
      title: '',
      start: range.start,
      end: range.end,
      color: 'blue'
    }
    isOpen.value = true
  }

  const close = () => {
    isOpen.value = false
    editData.value = null
  }

  return { isOpen, editData, openForNew, close }
}
