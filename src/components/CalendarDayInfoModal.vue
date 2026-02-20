<template>
  <div
      v-if="show"
      class="calendar-popover"
      :style="style"
  >
    <div class="popover-header">
      {{ formattedDate }}
    </div>

    <div class="popover-body">

      <div v-for="entry in entries" :key="entry.id" class="popover-entry">

        <div class="marker-wrapper">

          <span
              class="entry-marker"
              :class="entry.isFullDay || entry.isBar ? 'is-bar' : 'is-dot'"
              :style="{ backgroundColor: entry.color }"
          ></span>
        </div>

        <span class="entry-title">{{ entry.title }}</span>

      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  show: boolean;
  day: any;
  entries: any[];
  anchorRect: DOMRect | null;
}>();

const formattedDate = computed(() => {
  if (!props.day?.date) return '';
  const date = new Date(props.day.date);
  return date.toLocaleDateString('de-DE', {
    day: 'numeric',
    month: 'long'
    // weekday: 'long' // Optional: "Donnerstag, 19. Februar"
  });
});

const style = computed(() => {
  if (!props.anchorRect) return { display: 'none' };

  const padding = 1;
  const viewportWidth = window.innerWidth;

  // Wir setzen keine feste Breite mehr im JS, sondern lassen CSS mit min/max arbeiten
  let left = props.anchorRect.right + padding;

  // Grobe Schätzung für den Viewport-Check (ca. 250px max)
  if (left + 250 > viewportWidth) {
    left = props.anchorRect.left - padding;
    // Wir nutzen hier CSS 'transform: translateX(-100%)' um es nach links zu schieben
  }

  return {
    position: 'fixed' as const,
    top: `${props.anchorRect.top}px`,
    left: `${left}px`,
    // Nutzt transform, falls es links angezeigt werden muss (logik oben)
    transform: left < props.anchorRect.left ? 'translateX(-100%)' : 'none',
    zIndex: 999999
  };
});
</script>

<style scoped>
.calendar-popover {
  background: var(--bg-context);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
  padding: 12px;
  pointer-events: none;

  min-width: 100px;
  max-width: 260px;
  width: max-content;
  height: auto;
  max-height: 400px;
  overflow-y: auto;
}

.popover-header {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  margin-bottom: 8px;
  border-bottom: 1px solid var(--border-color);
  padding-bottom: 4px;
}

.popover-entry {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

.marker-wrapper {
  width: 14px; /* Breite des größten Elements (oder etwas mehr) */
  display: flex;
  justify-content: center; /* Zentriert Punkt/Strich horizontal */
  align-items: center;
  flex-shrink: 0;
}

.entry-marker {
  background-color: currentColor; /* Nutzt die inline gesetzte Background-Farbe */
  flex-shrink: 0;
}

/* Der Punkt */
.entry-marker.is-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

/* Der vertikale Strich (angepasst auf Dots) */
.entry-marker.is-bar {
  width: 3px;         /* Etwas dicker für bessere Sichtbarkeit */
  height: 14px;
  border-radius: 2px;
}

.entry-title {
  margin-left: 12px; /* Fester Abstand ab der Mitte des Markers */
  font-size: 0.85rem;
  line-height: 1.2;
  color: var(--text-main);
 /* white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;*/
  white-space: normal; /* Erlaubt Zeilenumbruch */
  word-wrap: break-word;
  display: -webkit-box;
  line-clamp: 2;
  -webkit-line-clamp: 2; /* Zeigt maximal 2 Zeilen, dann kommt "..." */
  -webkit-box-orient: vertical;


}
</style>
