<template>
  <section class="todo-panel" :class="{ 'is-dragging': store.isDragging.value }" v-if="selectedList">
    <header class="panel-header">
      <div class="title-row">
        <h1 :class="{'is-inactive': !selectedList.isActive}">
          {{ selectedList.title }}
          <span v-if="!selectedList.isActive" class="hl-supplement">(archiviert)</span>
        </h1>
      </div>
    </header>

    <div v-if="selectedList.isActive" class="input-section">
      <div class="input-wrapper">
        <input v-model="newTodoText" @keyup.enter="handleAddTodo" placeholder="Neue Aufgabe..." class="todo-input" />
        <button @click="handleAddTodo" :disabled="!newTodoText.trim()" class="add-button">Hinzufügen</button>
      </div>
    </div>

    <div class="todo-list">
      <draggable
          v-model="selectedList.todos"
          group="nested-todos"
          item-key="id"
          handle=".todo-row"
          :swap-threshold="0.7"
          :invert-swap="true"
          :animation="200"
          ghost-class="sortable-ghost"
          @start="store.setDragging(true)"
          @end="store.setDragging(false)"
          @change="store.handleTodoDrag()"
      >
        <template #item="{ element }">
          <TodoItemRow :item="element" :is-top-level="true" />
        </template>
        <template #footer>
          <div style="min-height: 40px;"></div>
        </template>
      </draggable>
    </div>
  </section>

  <section class="todo-panel empty-state" v-else>
    <p>Wähle eine Liste aus, um deine Aufgaben zu sehen.</p>
  </section>

  <AppContextMenu v-if="contextMenu.show" :closeOnMouseLeave="false" :useRadiusCheck="true" :radius="40" />
</template>

<script setup lang="ts">
import { ref }                from 'vue'
import draggable              from 'vuedraggable'

import AppContextMenu         from '@/components/AppContextMenu.vue'
import TodoItemRow            from '@/components/TodoItemRow.vue'
import { useTodoLists }       from '@/composables/useTodoLists.ts'
import { useContextMenu }     from '@/composables/useContextMenu'

const store                   = useTodoLists()
const { selectedList }        = store
const { contextMenu }         = useContextMenu()

const newTodoText             = ref('')

const handleAddTodo = () => {
  if (!newTodoText.value.trim() || !selectedList.value) return
  selectedList.value.todos.push({
    id: Date.now().toString(), text: newTodoText.value.trim(), isDone: false, subTodos: []
  })
  newTodoText.value = ''
  store.saveToLocalStorage()
}
</script>

<style scoped>
@import "@/assets/styles/todo-item.css";

.todo-panel { flex: 1; display: flex; flex-direction: column; background: var(--bg-main); padding: var(--spacing-m) 0 0 var(--spacing-l); }
.title-row h1 { font-size: 1.5rem; margin: 10px 0; color: var(--text-main); }
.hl-supplement { color: var(--text-muted); font-size: 1rem; font-weight: normal; margin-left: 8px; }
.input-section { margin-right: var(--spacing-l); }
.input-wrapper { display: flex; gap: 10px; }
.todo-input { flex: 1; padding: 12px; border: 1px solid var(--border-light); border-radius: 8px; outline: none; }
.todo-list { padding-top: var(--spacing-l); padding-right: var(--spacing-l); }
.is-dragging { user-select: none; }
</style>
