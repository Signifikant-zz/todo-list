import { ref } from 'vue'

// --- INTERFACES ---

// --- GLOBAL STATE (SINGLETON) ---
const isAgendaExpanded = ref(localStorage.getItem('ui_agenda_expanded') !== 'false')
const isCalendarExpanded = ref(localStorage.getItem('ui_calendar_expanded') !== 'false')


// --- UI & DRAG STATE (GLOBAL) ---


/**
 * DER STORE
 */
export function useCalendar() {

  // --- COMPUTED PROPERTIES ---



  // --- PERSISTENZ ---
  const saveToLocalStorage = () => {
    localStorage.setItem('ui_agenda_expanded', isAgendaExpanded.value.toString())
    localStorage.setItem('ui_calendar_expanded', isCalendarExpanded.value.toString())
  }

  // const loadFromLocalStorage = () => {
  //
  // }


  // --- ACTIONS ---
  const toggleAgenda = () => {
    isAgendaExpanded.value = !isAgendaExpanded.value
  }


  // --- DRAG & DROP ACTIONS ---


  return {
    // State
    isAgendaExpanded,
    isCalendarExpanded,


    // Computed


    // Methoden
    toggleAgenda,
    saveToLocalStorage
  }
}

// HELPER (nur lokal)
