<template>
  <div
      class="calendar-wrapper"
      @mousedown.capture="onGlobalMouseDown"
  >
<!--    <Calendar-->
<!--        :attributes="calendarAttributes"-->
<!--        expanded-->
<!--        trim-weeks-->
<!--        v-model.range="selectedRange"-->
<!--        @contextmenu.prevent="onDayRightClick"-->
<!--    />-->
    <Calendar
        :attributes="calendarAttributes"
        expanded
        trim-weeks
        v-model.range="selectedRange"
        @mousedown.native.self="selectedRange = null"
        @contextmenu.prevent="onDayRightClick"
    >
      <template #day-content="{ day, attributes }">
        <div
            class="day-flex-wrapper"
            :class="{ 'is-active-month': !day.notInMonth }"
            @mousedown="onDayMouseDown($event, day)"
            @mouseenter="onDayMouseEnter($event, day, attributes)"
            @mouseleave="onDayMouseLeave"
        >
          <div
              v-if="(attributes as any[]).some(a => a.key === 'selection')"
              class="marker-selection"
              :class="getSelectionClass(day, attributes)"
          ></div>

          <div class="dynamic-top-spacer"></div>

          <div class="number-stack">
            <div v-if="(attributes as any[]).find(a => a.key === 'today')" class="marker-today"></div>
            <span class="number-text">{{ day.day }}</span>
          </div>

          <div class="content-filler"></div>

          <div class="footer-area">
            <div class="dots-grid">
              <div v-for="attr in (attributes as any[]).filter(a => a.customData && !a.customData.isBar)"
                   :key="attr.key"
                   class="ui-dot"
                   :style="{ backgroundColor: attr.customData.color }">
              </div>
            </div>
            <div class="bar-zone">
              <div v-if="(attributes as any[]).find(a => a.customData?.isBar)"
                   class="ui-bar"
                   :style="{ backgroundColor: (attributes as any[]).find(a => a.customData?.isBar).customData.color }">
              </div>
            </div>
          </div>
        </div>
      </template>
    </Calendar>

    <Teleport to="body">
      <CalendarDayInfoModal v-bind="popoverData" />
    </Teleport>

<!--    <div v-if="selectedDate" class="selection-info">-->
<!--      Ausgewählter Tag: {{ selectedDate.toLocaleDateString() }}-->
<!--    </div>-->
  </div>
</template>

<script setup lang="ts">

import {
  ref,
  computed,
  watch
}                             from 'vue';

import { Calendar }           from 'v-calendar';
import 'v-calendar/style.css';

import CalendarDayInfoModal   from '@/components/CalendarDayInfoModal.vue'

import { useContextMenu }     from '@/composables/useContextMenu'
import { useCalendarModal }   from '@/composables/useCalendarModal'
import { useCalendarEntries } from '@/composables/useCalendarEntries'

const { openContextMenu }     = useContextMenu()
const { openForNew }          = useCalendarModal()
const { entries }             = useCalendarEntries()

interface DateRange {
  start: Date;
  end: Date;
}

const selectedRange = ref<DateRange | null>(null);

watch(selectedRange, (newRange) => {
  if (newRange) {
    console.log("Range ausgewählt:", newRange.start, "bis", newRange.end);
  }
});

const calendarAttributes = computed(() => {
  const attrs: any[] = [];

  // Heute Markierung
  attrs.push({ key: 'today', dates: new Date() });

  // Auswahl Markierung
  if (selectedRange.value) {
    attrs.push({
      key: 'selection',
      dates: selectedRange.value,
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

const onDayClick = (day: any) => {
  if (!day || day.notInMonth) {
    selectedRange.value = null; // Klick auf graue Tage löscht Auswahl
    return;
  }

  // Wenn man auf den bereits einzeln selektierten Tag klickt -> Abwählen (Toggle)
  if (selectedRange.value &&
      selectedRange.value.start.getTime() === day.date.getTime() &&
      selectedRange.value.end.getTime() === day.date.getTime()) {
    selectedRange.value = null;
    return;
  }

  // Normaler Klick setzt Einzel-Tag
  selectedRange.value = { start: day.date, end: day.date };
};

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
      selectedRange.value = { start: clickedDate, end: clickedDate };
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

const isDragging = ref(false);
const hoveredDay = ref<any>(null);
let hoverTimer: ReturnType<typeof setTimeout> | null = null;
const popoverData = ref({
  show: false,
  day: null as any,
  entries: [] as any[],
  anchorRect: null as DOMRect | null
});

const onDayMouseDown = (event: MouseEvent, day: any) => {
  // Wenn es NICHT die linke Maustaste ist, brechen wir hier ab.
  // Der Rechtsklick wird separat in onDayRightClick behandelt.
  if (event.button !== 0) return;

  // 1. Abwahl: Klick auf graue/leere Zellen (nicht im aktuellen Monat)
  if (!day || day.notInMonth) {
    selectedRange.value = null;
    isDragging.value = false;
    return;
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
    selectedRange.value = null;
    isDragging.value = false;
  } else {
    // 4. Sonst: Neue Auswahl starten und Drag-Modus aktivieren
    isDragging.value = true;
    selectedRange.value = {
      start: new Date(day.date),
      end: new Date(day.date)
    };
  }
};

const onDayMouseEnter = (event: MouseEvent, day: any, dayAttributes: any[] = []) => {
  // dragging
  if (isDragging.value && selectedRange.value && !day.notInMonth) {
    const start = selectedRange.value.start;
    const current = day.date;

    if (current < start) {
      // FEHLERFALL: User zieht nach hinten -> Auswahl aufheben
      selectedRange.value = null;
    } else {
      // NORMALFALL: Range nach vorne erweitern
      selectedRange.value = {
        ...selectedRange.value,
        end: current
      };
    }
  }

  // Popover
  if (hoverTimer) clearTimeout(hoverTimer);

  if (!isDragging.value && day && !day.notInMonth) {

    const dayEntries = dayAttributes
        .filter(a => a.customData)
        .map(a => a.customData);

    if (dayEntries.length > 0) {
      // WICHTIG: Das Rect VOR dem Timeout sichern
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();

      hoverTimer = setTimeout(() => {
        // Wir setzen das Objekt komplett neu
        popoverData.value = {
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
  popoverData.value.show = false;
};

// Globales Mouseup, damit das "Ziehen" aufhört, auch wenn man außerhalb loslässt
if (typeof window !== 'undefined') {
  window.addEventListener('mouseup', () => {
    isDragging.value = false;
  });
}

const getSelectionClass = (day: any, attributes: any) => {
  const range = selectedRange.value;
  if (!range || range.start.getTime() === range.end.getTime()) return 'is-single';

  const isStart = day.date.getTime() === range.start.getTime();
  const isEnd = day.date.getTime() === range.end.getTime();

  if (isStart) return 'is-start';
  if (isEnd) return 'is-end';
  return 'is-middle';
};

const onGlobalMouseDown = (event: MouseEvent) => {
  if (event.button !== 0) return; // Rechtsklick ignorieren

  const target = event.target as HTMLElement;

  // Wir prüfen, ob der Klick innerhalb deines aktiven Day-Wrappers gelandet ist
  const isInsideActiveDay = target.closest('.is-active-month');

  // NUR wenn wir NICHT auf einen aktiven Tag geklickt haben, setzen wir zurück
  if (!isInsideActiveDay) {
    selectedRange.value = null;
    isDragging.value = false;
    // Wir rufen hier KEIN stopPropagation auf, damit der Kalender
    // (z.B. für Monatswechsel-Buttons) normal weiterarbeiten kann.
  }
};

</script>

<style scoped>
.calendar-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

:deep(*) {
  box-sizing: border-box;
}

/* 1. Die gesamte Plugin-Struktur auf volle Höhe zwingen */
:deep(.vc-container),
:deep(.vc-pane-container),
:deep(.vc-pane-layout),
:deep(.vc-pane) {
  height: 100% !important;
  display: flex;
  flex-direction: column;
  border: none;
  background: transparent;
}

/* 2. Das Grid-System: 7 Spalten fix, Zeilen dynamisch */
:deep(.vc-weeks) {
  display: grid !important;
  flex: 1;
  height: 100%;

  /* Fixiert die 7 Spalten für die Wochentage */
  grid-template-columns: repeat(7, 1fr) !important;

  /* Definiert nur die erste Zeile (Header) als auto-sized */
  grid-template-rows: auto !important;

  /* Alle weiteren Zeilen (die Wochen) teilen sich den Restplatz gleichmäßig (1fr) */
  grid-auto-rows: 1fr !important;
}

/* 3. Header (Mo, Di, Mi...) neutralisieren, damit sie ins Grid passen */
:deep(.vc-weekdays) {
  display: contents;
}

:deep(.vc-weekday) {
  grid-row: 1; /* Zwingt die Buchstaben immer in die erste Zeile */
  text-align: center;
  padding: 10px 0;
  font-weight: 600;
  color: var(--text-muted);
}

/* 4. Wochen-Container auflösen, damit die Tage direkt im Grid liegen */
:deep(.vc-week) {
  display: contents;
}

/* 5. Die einzelnen Tages-Kästchen */
:deep(.vc-day) {
  min-height: 0 !important; /* Erlaubt das Skalieren ohne Blockade */
  height: 100%;
  border: 0.5px solid var(--border-color);
  background-color: var(--bg-context);
  display: flex;
  flex-direction: column;
}

:deep(.vc-day-content) {
  font-size: 1.1rem;
  font-weight: 600;
  margin: 5px;
}

/* 6. Info-Bereich unter dem Kalender */
.selection-info {
  padding: 10px;
  background: var(--bg-sidebar);
  border-top: 1px solid var(--border-color);
  font-size: 0.9rem;
}

/* 7. Markierungen (Dots & Bars) positionieren */
:deep(.vc-day.vc-selected) {
  background-color: rgba(var(--primary), 0.1) !important;
  outline: 2px solid var(--primary);
  outline-offset: -2px;
  z-index: 10; /* Damit der Rahmen über den Nachbarzellen liegt */
}

/* Bei einer Range: Verbindungs-Hintergrund (optional) */
:deep(.vc-day-layer .vc-highlight) {
  display: none; /* Wir schalten die Standard-Kreise aus, da wir den Rahmen nutzen */
}

.day-flex-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  overflow: hidden;
  /* Verhindert, dass die Zelle den Kalender sprengt */
  min-height: 0;
  user-select: none;
}

/* 30% Abstand von oben, der bei Druck verschwindet */
.dynamic-top-spacer {
  flex: 0 1 30%; /* 30% Basis, wächst nicht (0), schrumpft aber (1) */
}

.number-stack {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  /* Skalierung der Zahl: zwischen 14px und 20px */
  font-size: clamp(0.9rem, 2vh, 1.2rem);
  flex-shrink: 1; /* Darf kleiner werden wenn nötig */
  min-height: 20px;
}

.content-filler {
  flex: 1 1 auto; /* Nimmt allen übrigen Platz ein */
}

.footer-area {
  width: 100%;
  flex-shrink: 0; /* Footer wird nicht zerquetscht */
}

.dots-grid {
  display: flex;
  flex-wrap: wrap; /* Mehrzeilig wenn nötig */
  justify-content: center;
  gap: 3px;
  padding-top: 2px;
}

.ui-dot {
  /* Skalierung der Dots: zwischen 5px und 10px */
  width: clamp(5px, 1.5vh, 10px);
  aspect-ratio: 1 / 1;
  border-radius: 50%;
}

.bar-zone {
  height: 6px;
  width: 100%;
  margin-top: 2px;
}

.ui-bar {
  width: 100%;
  height: 100%;
}

/* Marker-Positionierung (absolut zum Stack) */
.marker-today {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  aspect-ratio: 1 / 1;
  height: 130%;
  background: var(--primary);
  opacity: 0.15;
  border-radius: 50%;
}
.marker-selection {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border: 2px solid var(--primary);
  background-color: rgba(var(--primary), 0.1);
  pointer-events: none;
  z-index: 20;
  aspect-ratio: auto;
  transform: none;
  border-radius: 0;
}
.marker-selection.is-start { border-right: none; border-radius: 4px 0 0 4px; }
.marker-selection.is-middle { border-left: none; border-right: none; border-radius: 0; }
.marker-selection.is-end { border-left: none; border-radius: 0 4px 4px 0; }
.marker-selection.is-single { border-radius: 4px; }

.is-active-month {
  cursor: pointer;
}

</style>
