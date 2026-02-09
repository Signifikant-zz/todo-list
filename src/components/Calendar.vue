<template>
  <div class="calendar-container">
    <Calendar
        :attributes="attributes"
        expanded
        trim-weeks
        @dayclick="onDayClick"
    />

    <div v-if="selectedDate" class="selection-info">
      Ausgewählter Tag: {{ selectedDate.toLocaleDateString() }}
    </div>
  </div>
</template>

<script setup lang="ts">

import { ref }                from 'vue';
import { Calendar }           from 'v-calendar';
import 'v-calendar/style.css';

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

:deep(.vc-container) {
  border: none;
  background: transparent;
  width: 100%;
  height: 100%; /* Wichtig: Der Kalender soll die Höhe füllen */
}

/* Wir machen die Tages-Kästchen flexibel, aber stabil */
:deep(.vc-weeks) {
  padding: 0;
  /* Erlaubt den Zeilen, so viel Platz wie möglich einzunehmen,
     aber mindestens 100px hoch zu sein, wenn das Panel groß ist */
  grid-auto-rows: minmax(min(100px, 15vh), 1fr);
}

:deep(.vc-day) {
  min-height: 80px;
  padding: 5px;
  border: 0.5px solid var(--border-color); /* Ein feines Gitter hilft bei der Orientierung */
}

/* Die Zahl im Kästchen etwas präsenter machen */
:deep(.vc-day-content) {
  font-size: 1.1rem;
  font-weight: 600;
}
</style>
