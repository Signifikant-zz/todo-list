<template>
  <div class="calendar-wrapper">
    <Calendar
        :attributes="attributes"
        expanded
        trim-weeks
        v-model.range="selectedRange"
        @dayclick="onDayClick"
        @contextmenu.prevent="onDayRightClick"
    />

<!--    <div v-if="selectedDate" class="selection-info">-->
<!--      Ausgewählter Tag: {{ selectedDate.toLocaleDateString() }}-->
<!--    </div>-->
  </div>
</template>

<script setup lang="ts">

import { ref }                from 'vue';

import { Calendar }           from 'v-calendar';
import 'v-calendar/style.css';

import { useContextMenu }     from '@/composables/useContextMenu'
import { useCalendarModal }   from '@/composables/useCalendarModal'
// import { useCalendarEntries } from '@/composables/useCalendarEntries'

const { openContextMenu }     = useContextMenu()
const { openForNew }          = useCalendarModal()
// const { entries }             = useCalendarEntries()

const selectedRange           = ref({ start: new Date(), end: new Date() })

// const attributes = computed(() => {
//   return entries.value.map(entry => ({
//     key: entry.id,
//     highlight: { color: entry.color, fillMode: 'light' },
//     dates: { start: entry.start, end: entry.end },
//     popover: { label: entry.title }
//   }))
// })

const selectedDate = ref<Date | null>(null);

const attributes = ref<any[]>([
  {
    key: 'today',
    highlight: {
      color: 'blue',
      fillMode: 'light',
    },
    dates: new Date(),
  },
]);

const onDayClick = (day: any) => {
  selectedDate.value = day.date;
  console.log('Tag ausgewählt für Editiermodus:', day.id); // Format YYYY-MM-DD
};

const onDayRightClick = (event: MouseEvent) => {
  // 1. Finde das Element unter der Maus, das ein Kalendertag ist
  const target = event.target as HTMLElement;
  const dayEl = target.closest('.vc-day'); // Diese Klasse nutzt V-Calendar intern

  if (!dayEl) return;


  // 2. Suche die Klasse, die das Datum enthält (z.B. "id-2026-02-16")
  const dateClass = Array.from(dayEl.classList).find(cls => cls.startsWith('id-'));

  if (dateClass) {
    const dateStr = dateClass.replace('id-', ''); // Extrahiert "2026-02-16"
    const clickedDate = new Date(dateStr);

    // 3. Markierung aktualisieren (Range auf diesen einen Tag setzen)
    selectedRange.value = { start: clickedDate, end: clickedDate };

    // 4. Kontextmenü mit dem nativen Event öffnen
    openContextMenu(event, [
      {
        label: 'Neuer Termin',
        action: () => openForNew(selectedRange.value)
      }
    ]);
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
</style>
