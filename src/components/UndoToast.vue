<template>
  <Transition name="toast">
    <div v-if="showUndoToast && undoAction" class="undo-toast">

      <div class="progress-bar">
        <div class="progress-fill"></div>
      </div>

      <div class="toast-content">
        <span class="message">
          {{ undoAction.type === 'list' ? 'Liste' : 'Eintrag' }} gelöscht
        </span>
        <div class="actions">
          <button @click="handleUndoDeletion" class="undo-btn">Rückgängig</button>
          <button @click="commitDeletion" class="close-btn">✕</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">

import { useUndoToast }       from '@/composables/useUndoToast'
import { useTodoLists }       from '@/composables/useTodoLists'
import { useTodoItems }       from '@/composables/useTodoItems'

const toastService            = useUndoToast()
const listService             = useTodoLists()
const itemService             = useTodoItems()

const showUndoToast           = toastService.showUndoToast
const undoAction              = toastService.undoAction

const { commitDeletion }      = toastService

const handleUndoDeletion = () => {
  if (!undoAction.value) return

  if (undoAction.value.type === 'list') {
    // Ruf die Wiederherstellung im Listen-Store auf
    listService.undoDeleteList(undoAction.value)
  } else {
    // Ruf die Wiederherstellung im Item-Store auf
    itemService.undoDeleteItem(undoAction.value)
  }

  // Danach den Toast schließen
  commitDeletion()
}

</script>

<style scoped>
.undo-toast {
  position: fixed;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--bg-sidebar);
  border: 1px solid var(--border-color);
  color: var(--text-main);
  min-width: 320px;
  border-radius: 10px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.2);
  z-index: 10000;
  overflow: hidden;
}

.toast-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
}

.message {
  font-size: 0.95rem;
  font-weight: 500;
  opacity: 0.9;
}

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.undo-btn {
  background: none;
  border: none;
  color: var(--accent-blue);
  font-weight: 600;
  cursor: pointer;
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.undo-btn:hover {
  opacity: 0.7;
}

.close-btn {
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  font-size: 1.1rem;
  padding-left: 5px;
}

/* PROGRESS BAR */
.progress-bar {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 2px;
  background: rgba(0, 0, 0, 0.05);
}

.progress-fill {
  height: 100%;
  background: var(--accent-blue);
  width: 100%;
  animation: shrink 6s linear forwards;
  transform-origin: left;
}

@keyframes shrink {
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
}

/* TRANSITION */
.toast-enter-active, .toast-leave-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}
.toast-enter-from {
  opacity: 0;
  transform: translate(-50%, 40px);
}
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, 10px);
}
</style>
