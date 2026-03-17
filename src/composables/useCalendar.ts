import {
  computed,
  ref,
  readonly
}                             from 'vue'

import { useContextMenu }     from '@/composables/useContextMenu'
import { useCalendarModal }   from '@/composables/useCalendarModal'
import { useCalendarEntries } from '@/composables/useCalendarEntries'

const { openContextMenu }     = useContextMenu()
const { openForNew }          = useCalendarModal()
const { entries }             = useCalendarEntries()

let isInitialized = false;

// --- INTERFACES ---
export interface DateRange {
  start: Date;
  end: Date;
}

export interface PopoverData {
  show: boolean;
  day: any;
  entries: any[];
  anchorRect: DOMRect | null;
}

// --- GLOBAL STATE  ---
const isAgendaExpanded = ref(true)
const isCalendarExpanded = ref(true)

const loadFromLocalStorage = () => {
  const savedAgenda = localStorage.getItem('ui_agenda_expanded')

  if (savedAgenda !== null) {
    isAgendaExpanded.value = savedAgenda === 'true'
  }

  const savedCalendar = localStorage.getItem('ui_calendar_expanded')
  if (savedCalendar !== null) {
    isCalendarExpanded.value = savedCalendar === 'true'
  }
}

// --- UI & DRAG STATE ---
const _selectedRange = ref<DateRange | null>(null);

const _isDragging = ref(false);

const _popoverData = ref<PopoverData>({
  show: false,
  day: null as any,
  entries: [] as any[],
  anchorRect: null
});

loadFromLocalStorage()

/**
 * DER STORE
 */
export function useCalendar() {

  const selectedRange         = readonly(_selectedRange)

  const isDragging            = readonly(_isDragging)

  const popoverData           = readonly(_popoverData);

  const setSelectedRange = (value: DateRange | null) => {
    _selectedRange.value = value
  }

  const setPopover = (data: any) => {
    _popoverData.value = data;
  };

  let hoverTimer: ReturnType<typeof setTimeout> | null = null;

  // --- COMPUTED PROPERTIES ---
  const calendarAttributes = computed(() => {
    const attrs: any[] = [];

    // Heute Markierung
    attrs.push({ key: 'today', dates: new Date() });

    // Auswahl Markierung
    if (_selectedRange.value) {
      attrs.push({
        key: 'selection',
        dates: _selectedRange.value,
      });
    }

    // Termine
    entries.value.forEach(entry => {
      const start = new Date(entry.startDate);
      const end = new Date(entry.endDate || entry.startDate);
      const isBar = entry.isFullDay || (start.toDateString() !== end.toDateString());

      attrs.push({
        key: `entry-${entry.id}`,
        dates: { start, end },
        customData: { ...entry, isBar }, // Wir geben alles an den Slot weiter
        popover: { label: entry.title, visibility: 'hover' } // Das Plugin-Popover bleibt aktiv!
      });
    });

    return attrs;
  });

  // --- PERSISTENZ ---
  const saveToLocalStorage = () => {
    localStorage.setItem('ui_agenda_expanded', isAgendaExpanded.value.toString())
    localStorage.setItem('ui_calendar_expanded', isCalendarExpanded.value.toString())
  }

  // --- ACTIONS ---
  const initGlobalListeners = () => {
    if (isInitialized || typeof window === 'undefined') return;

    const handleMouseUp = () => {
      _isDragging.value = false;
    };

    window.addEventListener('mouseup', handleMouseUp);
    isInitialized = true;

    // Optional: Falls du den Service komplett zerstören willst
    // return () => window.removeEventListener('mouseup', handleMouseUp);
  };

  const toggleAgenda = () => {
    isAgendaExpanded.value = !isAgendaExpanded.value
    saveToLocalStorage()
  }

  // --- DRAG & DROP ACTIONS ---
  const onDayRightClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement;
    const dayEl = target.closest('.vc-day');
    if (!dayEl) return;

    const dateClass = Array.from(dayEl.classList).find(cls => cls.startsWith('id-'));
    if (dateClass) {
      const clickedDate = new Date(dateClass.replace('id-', ''));
      const clickedTime = clickedDate.setHours(0,0,0,0);

      let isInside = false;
      if (selectedRange.value) {
        const startT = new Date(selectedRange.value.start).setHours(0,0,0,0);
        const endT = new Date(selectedRange.value.end).setHours(0,0,0,0);
        isInside = clickedTime >= startT && clickedTime <= endT;
      }

      // 4. Verhalten bei Rechtsklick:
      if (!isInside) {
        // Wenn man außerhalb der Range rechtsklickt: Range verwerfen, diesen Tag wählen
        _selectedRange.value = { start: clickedDate, end: clickedDate }
      }
      // Wenn isInside true ist, machen wir GAR NICHTS mit selectedRange (sie bleibt wie sie ist)

      // 5. Kontextmenü öffnen (nutzt die bestehende oder gerade aktualisierte Range)
      openContextMenu(event, [
        {
          label: 'Neuer Termin',
          action: () => openForNew(selectedRange.value!)
        }
      ]);
    }
  };

  const onDayMouseDown = (event: MouseEvent, day: any) => {
    // Wenn es NICHT die linke Maustaste ist, brechen wir hier ab.
    // Der Rechtsklick wird separat in onDayRightClick behandelt.
    if (event.button !== 0) return

    // 1. Abwahl: Klick auf graue/leere Zellen (nicht im aktuellen Monat)
    if (!day || day.notInMonth) {
      _selectedRange.value = null
      _isDragging.value = false
      return
    }

    const clickedTime = new Date(day.date).setHours(0, 0, 0, 0);

    // 2. Prüfen, ob der Klick in die bestehende Auswahl fällt (für Toggle/Abwahl)
    let isInside = false;
    if (selectedRange.value) {
      const startT = new Date(selectedRange.value.start).setHours(0, 0, 0, 0);
      const endT = new Date(selectedRange.value.end).setHours(0, 0, 0, 0);
      isInside = clickedTime >= startT && clickedTime <= endT;
    }

    // 3. Wenn bereits markiert -> Abwählen (Deselect)
    if (isInside) {
      _selectedRange.value = null
      _isDragging.value = false
    } else {
      // 4. Sonst: Neue Auswahl starten und Drag-Modus aktivieren
      _isDragging.value = true
      _selectedRange.value ={
        start: new Date(day.date),
        end: new Date(day.date)
      }
    }
  };

  const onDayMouseEnter = (event: MouseEvent, day: any, dayAttributes: any[] = []) => {
    // dragging
    if (_isDragging.value && selectedRange.value && !day.notInMonth) {
      const start = selectedRange.value.start
      const current = day.date

      if (current < start) {
        // FEHLERFALL: User zieht nach hinten -> Auswahl aufheben
        _selectedRange.value = null
      } else {
        // NORMALFALL: Range nach vorne erweitern
        _selectedRange.value = {
          ...selectedRange.value,
          end: current
        }
      }
    }

    // Popover
    if (hoverTimer) clearTimeout(hoverTimer);

    let isInsideSelection = false;
    if (selectedRange.value) {
      const checkTime = new Date(day.date).setHours(0, 0, 0, 0);
      const startT = new Date(selectedRange.value.start).setHours(0, 0, 0, 0);
      const endT = new Date(selectedRange.value.end).setHours(0, 0, 0, 0);
      isInsideSelection = checkTime >= startT && checkTime <= endT;
    }

    if (!_isDragging.value && !isInsideSelection && day && !day.notInMonth) {

      const dayEntries = dayAttributes
        .filter(a => a.customData)
        .map(a => a.customData);

      if (dayEntries.length > 0) {
        // WICHTIG: Das Rect VOR dem Timeout sichern
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();

        hoverTimer = setTimeout(() => {
          // Wir setzen das Objekt komplett neu
          _popoverData.value = {
            show: true,
            day: day,
            entries: dayEntries,
            anchorRect: rect
          };
        }, 300);
      }
    }
  };

  const onDayMouseLeave = () => {
    if (hoverTimer) {
      clearTimeout(hoverTimer);
      hoverTimer = null;
    }
    // Sofortiges Ausblenden
    _popoverData.value.show = false;
  };

  const onGlobalMouseDown = (event: MouseEvent) => {
    if (event.button !== 0) return; // Rechtsklick ignorieren

    const target = event.target as HTMLElement;

    // Wir prüfen, ob der Klick innerhalb deines aktiven Day-Wrappers gelandet ist
    const isInsideActiveDay = target.closest('.is-active-month');

    // NUR wenn wir NICHT auf einen aktiven Tag geklickt haben, setzen wir zurück
    if (!isInsideActiveDay) {
      _selectedRange.value= null
      _isDragging.value = false
      // Wir rufen hier KEIN stopPropagation auf, damit der Kalender
      // (z.B. für Monatswechsel-Buttons) normal weiterarbeiten kann.
    }
  }

  initGlobalListeners();

  return {
    // State
    isAgendaExpanded,
    isCalendarExpanded,
    isDragging,
    selectedRange,
    popoverData,

    // Computed
    calendarAttributes,

    // Methoden
    initGlobalListeners,
    toggleAgenda,
    saveToLocalStorage,
    setSelectedRange,
    setPopover,
    onDayRightClick,
    onDayMouseDown,
    onDayMouseEnter,
    onDayMouseLeave,
    onGlobalMouseDown
  }
}

// HELPER (nur lokal)
