<template>
  <div class="calendar-wrapper">
    <Calendar
        :attributes="attributes"
        expanded
        trim-weeks
        @dayclick="onDayClick"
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

// import { useCalendarEntries } from '@/composables/useCalendarEntries'


// const { entries }             = useCalendarEntries()
// const { openContextMenu, openEntryModal } = useOverlayManager()
// const range = ref({ start: new Date(), end: new Date() })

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
