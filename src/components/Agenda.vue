<template>
  <div class="agenda-wrapper">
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
            :class="{ 'has-link': entry.listId }"
            @click="openForEdit(entry)"
            @contextmenu.prevent="e => openEntryMenu(e, entry)"
        >
          <div class="color-indicator" :style="{ backgroundColor: entry.color }"></div>

          <div class="entry-info">
            <span class="entry-date">{{ formatDate(entry.start) }}</span>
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

          <button class="more-btn" @click.stop="e => openEntryMenu(e, entry)">
            ⋮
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
import { useTodoStore }       from '@/composables/useTodoStore'
import { useContextMenu }     from '@/composables/useContextMenu'

const { isAgendaExpanded, toggleAgenda } = useCalendar()
const { entries, deleteEntry }           = useCalendarEntries()
const { openForEdit }                    = useCalendarModal()
const { selectList }                     = useTodoStore()
const { openContextMenu }                = useContextMenu()

const sortedEntries = computed(() => {
  return [...entries.value].sort((a, b) => a.start.getTime() - b.start.getTime())
})

const formatDate = (d: Date) => {
  return d.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit' })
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
  ])
}
</script>

<style scoped>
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
  padding: var(--spacing-s);
  padding-top: 0;
  overflow-y: auto;
  height: 100%;
}

.entry-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 11px;
  cursor: pointer;
  transition: background 0.2s;
  border-radius: var(--radius);
  position: relative;
}

.entry-item:hover { background: var(--accent-hover); }

.color-indicator {
  width: 4px;
  height: 20px;
  border-radius: 2px;
  flex-shrink: 0;
}

.entry-info {
  display: flex;
  align-items: baseline;
  flex: 1;
  min-width: 0;
}

.entry-date {
  font-size: 0.8rem;
  color: var(--text-muted);
  width: 45px;
  flex-shrink: 0;
}

.entry-title {
  font-weight: 500;
  font-size: 0.95rem;
  color: var(--text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.link-icon {
  display: inline-block;
  margin-left: 6px;
  font-size: 0.85rem;
  color: var(--primary);
  opacity: 0.4;
  transition: opacity 0.2s;
  cursor: pointer;
}

.entry-item:hover .link-icon { opacity: 1; }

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

.entry-item:hover .more-btn { opacity: 1; }

.empty-state {
  padding: var(--spacing-m);
  color: var(--text-muted);
  font-size: 0.9rem;
  text-align: center;
}
</style>
