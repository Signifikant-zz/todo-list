<template>
  <div class="agenda-wrapper">
    <header class="agenda-header" @click="toggleAgenda">
      <h3>
        <span class="chevron" :class="{ 'is-rotated': isAgendaExpanded }">▶</span>
        Termine
      </h3>
    </header>
    <div v-if="isAgendaExpanded" class="agenda-content">
    </div>
  </div>
</template>

<script setup lang="ts">
import { useCalendar } from '@/composables/useCalendar'
const { isAgendaExpanded, toggleAgenda } = useCalendar()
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
</style>
