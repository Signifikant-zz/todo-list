<template>
  <section class="todo-panel" v-if="selectedList">
    <header class="panel-header">
      <div class="title-row">
        <h1 :class="{'is-inactive': !selectedList.isActive}">
          {{ selectedList.title }}
          <span
              v-if="!selectedList.isActive"
              class="hl-supplement"
          >
            (archiviert)
          </span>
        </h1>
      </div>
    </header>

    <div v-if="selectedList.isActive" class="input-section">
      <div class="input-wrapper">
        <input
            v-model="newTodoText"
            @keyup.enter="handleAddTodo"
            placeholder="Neue Aufgabe..."
            class="todo-input"
        />
        <button
            @click="handleAddTodo"
            :disabled="!newTodoText.trim()"
            class="add-button"
        >
          Hinzufügen
        </button>
      </div>
    </div>
    <div v-else class="input-section info-text">
      <p>Diese Liste ist archiviert. Reaktivieren Sie die Liste, um neue Aufgaben hinzuzufügen.</p>
    </div>

    <div class="todo-list">
      <draggable
          v-model="selectedList.todos"
          item-key="id"
          handle=".todo-row"
          :delay="100"
          :delay-on-touch-only="false"
          filter=".custom-checkbox-container, .menu-trigger-btn, .inline-edit-input"
          :prevent-on-filter="false"
          ghost-class="sortable-ghost"
          drag-class="sortable-drag"
          chosen-class="sortable-chosen"
          @end="store.saveToLocalStorage"
      >
        <template #item="{ element }">
          <div class="todo-row" @contextmenu.prevent="handleTodoMenu($event, element)">

            <div class="checkbox-area">
              <label class="custom-checkbox-container">
                <input
                    type="checkbox"
                    v-model="element.isDone"
                    @change="store.saveToLocalStorage"
                    :disabled="editingId === element.id"
                />
                <span class="checkmark" :class="{ 'is-editing-checkmark': editingId === element.id }"></span>
              </label>
            </div>

            <div class="content-area">
              <input
                  v-if="editingId === element.id"
                  v-model="editBuffer"
                  class="inline-edit-input"
                  @keyup.enter="finishTodoEdit(element)"
                  @blur="finishTodoEdit(element)"
                  @keyup.esc="store.cancelEdit()"
                  v-focus
              />
              <span
                  v-else
                  class="todo-text"
                  :class="{ 'is-done': element.isDone }"
              >
                {{ element.text }}
              </span>
            </div>

            <button
                v-if="editingId !== element.id"
                class="menu-trigger-btn"
                @click.stop="handleTodoMenu($event, element)"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="grey">
                <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
              </svg>
            </button>
          </div>
        </template>
      </draggable>
    </div>
  </section>

  <section class="todo-panel empty-state" v-else>
    <p>Wähle eine Liste aus, um deine Aufgaben zu sehen.</p>
  </section>

  <AppContextMenu
      v-if="contextMenu.show"
      :closeOnMouseLeave="false"
      :useRadiusCheck="true"
      :radius="40"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import draggable from 'vuedraggable'
import AppContextMenu from '@/components/AppContextMenu.vue'
import { useTodoStore } from '@/composables/useTodoStore.ts'

const store = useTodoStore()

// Destrukturierung direkt aus dem Store (OHNE toRefs)
const {
  selectedList,
  contextMenu,
  editingId,
  editBuffer,
  selectedListId
} = store

const newTodoText = ref('')

// Fokus-Direktive
const vFocus = {
  mounted: (el: HTMLElement) => el.focus()
}

const handleAddTodo = () => {
  if (!newTodoText.value.trim() || !selectedList.value) return
  selectedList.value.todos.push({
    id: Date.now().toString(),
    text: newTodoText.value.trim(),
    isDone: false
  })
  newTodoText.value = ''
  store.saveToLocalStorage()
}

const handleTodoMenu = (e: MouseEvent, todo: any) => {
  store.openMenu(e, [
    {
      label: 'Bearbeiten',
      action: () => store.startEdit(todo.id, todo.text)
    },
    {
      label: 'Löschen',
      variant: 'danger',
      action: () => {
        if (selectedListId.value) {
          // Nutzt die neue universelle Löschfunktion
          store.deleteWithUndo('todo', todo, selectedListId.value)
        }
      }
    }
  ])
}

const finishTodoEdit = (todo: any) => {
  store.applyEdit((newText) => {
    todo.text = newText
  })
}
</script>

<style scoped>
/* --- Panel Layout --- */
.todo-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: var(--bg-main);
  padding-top: var(--spacing-m);
  padding-left: var(--spacing-l);
}

.title-row h1 {
  font-size: 1.5rem;
  margin: 10px 0;
  color: var(--text-main);
  padding-bottom: var(--spacing-m);
}

/*.title-row h1.is-inactive {
  text-decoration: line-through;
}*/

.title-row h1 > .hl-supplement{
  color: var(--text-muted);
  font-size: 1rem;
  font-weight: normal;
}


/* --- Input Sektion --- */
.input-section {
  margin-right: var(--spacing-l);
}

.input-wrapper {
  display: flex;
  gap: 10px;
}

.todo-input {
  flex: 1;
  padding: 12px;
  border: 1px solid var(--border-light);
  border-radius: 8px;
  outline: none;
}

.todo-input:focus {
  border-color: var(--accent-blue);
}

/* --- Todo Liste & Rows --- */
.todo-list {
  padding-top: var(--spacing-l);
  padding-right: var(--spacing-l);
}

.todo-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 48px;
  padding: var(--spacing-s) var(--spacing-m);
  margin-top: var(--spacing-xs);
  border-bottom: 1px solid #f1f5f9;
  user-select: none;
  -webkit-user-select: none;
  transition: padding-left 0.2s ease, background-color 0.2s ease;
}

.todo-row:hover {
  background-color: #f8fafc;
  padding-left: 18px;
}

.checkbox-area {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  width: 32px;
}

.content-area {
  flex: 1;
  display: flex;
  align-items: center;
  margin-left: 8px;
}

/* --- Checkbox Styling --- */
.custom-checkbox-container {
  display: flex;
  align-items: center;
  cursor: pointer;
  position: relative;
  flex-shrink: 0;
}

.custom-checkbox-container input {
  position: absolute;
  opacity: 0;
  cursor: pointer;
  height: 0;
  width: 0;
}

.checkmark {
  height: 20px;
  width: 20px;
  background-color: #fff;
  border: 2px solid #e2e8f0;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease-in-out;
}

.custom-checkbox-container:hover input ~ .checkmark {
  border-color: var(--accent-blue);
}

.custom-checkbox-container input:checked ~ .checkmark {
  background-color: var(--accent-dark);
  border-color: var(--accent-dark);
}

.checkmark:after {
  content: "";
  display: none;
  width: 5px;
  height: 10px;
  border: solid white;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
  margin-bottom: 2px;
}

.custom-checkbox-container input:checked ~ .checkmark:after {
  display: block;
}

.is-editing-checkmark {
  opacity: 0.5;
  cursor: default;
}

/* --- Text & Inline Edit --- */
.todo-text {
  font-size: 1rem;
  color: var(--text-main);
  transition: all 0.2s;
}

.todo-text.is-done {
  color: #94a3b8;
  text-decoration: line-through;
}

.inline-edit-input {
  width: 100%;
  font-family: inherit;
  font-size: 1rem;
  border: none;
  border-bottom: 2px solid var(--accent-blue);
  background: transparent;
  outline: none;
  padding: 0;
  margin: 0;
  color: var(--text-main);
}

/* --- Menü Button --- */
.menu-trigger-btn {
  opacity: 0;
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.todo-row:hover .menu-trigger-btn {
  opacity: 1;
}

.menu-trigger-btn:hover {
  background-color: #f1f5f9;
  color: var(--text-main);
}

/* --- Drag & Drop --- */
.sortable-drag {
  opacity: 1;
  background-color: #ffffff !important;
  box-shadow: 0 15px 30px rgba(0, 0, 0, 0.1);
}

.sortable-ghost {
  opacity: 0.2;
  background-color: var(--accent-blue) !important;
}
</style>
