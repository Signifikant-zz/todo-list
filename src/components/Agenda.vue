<template>
  <div
      class="agenda-wrapper"
      :class="{'is-expanded': isAgendaExpanded }"
  >
    <header class="agenda-header" @click="toggleAgenda">
      <h3>
        <span class="chevron" :class="{ 'is-rotated': isAgendaExpanded }">▶</span>
        Termine
      </h3>
    </header>

    <div v-if="isAgendaExpanded" class="agenda-content">
      <div v-if="sortedEntries.length === 0" class="empty-state">
        Keine anstehenden Termine
      </div>
      <div v-else class="entry-list">
        <div
            v-for="entry in sortedEntries"
            :key="entry.id"
            class="entry-item"
            :class="{ 'has-link': entry.listId, 'is-active-context': contextMenu.activeItem === entry }"
            @contextmenu.prevent="e => openEntryMenu(e, entry)"
        >
          <div class="color-indicator" :style="{ backgroundColor: entry.color }"></div>

          <div class="entry-info">
            <div class="entry-time-block">
              <span class="entry-date">{{ formatDate(entry.startDate) }}</span>

              <span v-if="entry.isFullDay" class="entry-all-day">Ganztägig</span>

              <div class="entry-time-detail">
                {{ entry.startTime }}<template v-if="entry.endTime && entry.endTime !== entry.startTime">&thinsp;–&thinsp;{{ entry.endTime }}</template>
              </div>
            </div>

            <div class="entry-main">
              <span class="entry-title">
                {{ entry.title }}
                <span
                    v-if="entry.listId"
                    class="link-icon"
                    @click.stop="goToRelation(entry)"
                    title="Zur Liste springen"
                >
                  ↗
                </span>
              </span>
            </div>
          </div>

          <button class="more-btn" @click.stop="e => openEntryMenu(e, entry)">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed }           from 'vue'
import { useCalendar }        from '@/composables/useCalendar'
import { useCalendarEntries } from '@/composables/useCalendarEntries'
import { useCalendarModal }   from '@/composables/useCalendarModal'
import { useTodoLists }       from '@/composables/useTodoLists'
import { useContextMenu }     from '@/composables/useContextMenu'

const {
  isAgendaExpanded,
  toggleAgenda
}                             = useCalendar()
const {
  entries,
  deleteEntry
}                             = useCalendarEntries()
const { openForEdit }         = useCalendarModal()
const { selectList }          = useTodoLists()
const {
  openContextMenu,
  contextMenu
}                             = useContextMenu()

const sortedEntries = computed(() => {
  return [...entries.value].sort((a, b) => {
    const timeA = a.startDate ? new Date(a.startDate).getTime() : 0;
    const timeB = b.startDate ? new Date(b.startDate).getTime() : 0;
    return timeA - timeB;
  });
});

const formatDate = (d: any) => {
  if (!d || !(d instanceof Date || !isNaN(Date.parse(d)))) {
    return '??.??.'; // Fallback, falls das Datum kaputt ist
  }
  const dateObj = new Date(d);
  return dateObj.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit' });
}

const goToRelation = (entry: any) => {
  if (entry.listId) {
    selectList(entry.listId)
    // TODO: Scroll-to-Todo Logik ergänzen
  }
}

const openEntryMenu = (e: MouseEvent, entry: any) => {
  openContextMenu(e, [
    { label: 'Bearbeiten', action: () => openForEdit(entry) },
    { label: 'Löschen', variant: 'danger', action: () => deleteEntry(entry.id) }
  ], entry)
}
</script>

<style scoped>
.agenda-wrapper{
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  overflow-y: hidden;
}

.agenda-wrapper.is-expanded {
  animation: delayedScroll 0s forwards;
  animation-delay: 0.5s;
}

@keyframes delayedScroll {
  to { overflow-y: auto; }
}


.agenda-header {
  height: 64px;
  display: flex;
  align-items: center;
  padding: 0 1rem;
  cursor: pointer;
  background: var(--bg-sidebar);
}

h3 { font-size: 1.1rem; font-weight: 600; color: var(--text-main); margin: 0; display: flex; align-items: center; }

.chevron { display: inline-block; transition: transform 0.2s; margin-right: 8px; font-size: 0.7rem; }
.chevron.is-rotated { transform: rotate(90deg); }

.agenda-content {
  flex: 1;
  padding: var(--spacing-s);
  padding-top: 0;
  min-height: 0;
  height: 100%;
}

.entry-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 11px;
  cursor: default;
  transition: background 0.2s;
  border-radius: var(--radius);
  position: relative;
}

.entry-item:hover, .is-active-context { background: var(--accent-hover); }

.color-indicator {
  width: 4px;
  height: 24px; /* Etwas höher für das zweizeilige Layout */
  border-radius: 2px;
  flex-shrink: 0;
}

/* Struktur-Anpassung */
.entry-info {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  gap: 12px;
}

.entry-time-block {
  width: 65px; /* Feste Breite sorgt für Fluchtlinie des Titels */
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.entry-date {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--text-main);
}

.entry-time-detail,
.entry-all-day {
  font-size: 0.7rem;
  color: var(--text-muted);
}

.entry-time-detail {
  display: flex;
  flex-direction: column;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.3px;
}

.time-sep {
  opacity: 0.7;
  font-size: 0.65rem;
}

.entry-main {
  flex: 1;
  min-width: 0;
}

.entry-title {
  font-weight: 500;
  font-size: 0.95rem;
  color: var(--text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: flex;
  align-items: center;
}

.link-icon {
  display: inline-block;
  margin-left: 6px;
  font-size: 0.85rem;
  color: var(--primary);
  opacity: 0.6;
  transition: opacity 0.2s;
  cursor: pointer;
}

.entry-item .link-icon:hover { opacity: 1; }

.more-btn {
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 4px 8px;
  font-size: 1.1rem;
  opacity: 0;
  transition: opacity 0.2s;
}

.entry-item:hover .more-btn { opacity: 0.6; }

.entry-item .more-btn:hover,
.is-active-context .more-btn
{ opacity: 1; }

.empty-state {
  padding: var(--spacing-m);
  color: var(--text-muted);
  font-size: 0.9rem;
  text-align: center;
}
</style>
