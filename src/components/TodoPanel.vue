<template>

  <section class="todo-panel" v-if="selectedList">
    <header class="panel-header">
      <div class="title-row">
        <h1
          :class="{'is-inactive': !selectedList.isActive}"
        >{{ selectedList.title }}</h1>
      </div>
    </header>

    <div
        v-if="selectedList.isActive"
        class="input-section"
    >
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
    <div
        v-else
        class="input-section info-text"
    >
      <p>Diese Liste ist archiviert. Reaktivieren Sie die Liste, um neue Aufgaben hinzuzufügen.</p>
    </div>

    <div class="todo-list">
      <draggable
          v-model="selectedList.todos"
          item-key="id"
          handle=".todo-row"
          :delay="150"
          :delay-on-touch-only="false"
          filter=".custom-checkbox-container, .menu-trigger-btn, .inline-edit-input"
          :prevent-on-filter="false"
          ghost-class="sortable-ghost"
          drag-class="sortable-drag"
          chosen-class="sortable-chosen"
          @end="saveToLocalStorage"
      >
        <template #item="{ element }">
          <div
              class="todo-row"
              @contextmenu.prevent="handleTodoMenu($event, element)"
          >
            <label class="custom-checkbox-container">
              <input
                  type="checkbox"
                  v-model="element.isDone"
                  @change="saveToLocalStorage"
              />
              <span class="checkmark"></span>
              <span
                  class="todo-text"
                  :class="{ 'is-done': element.isDone }">
                {{ element.text }}
              </span>
            </label>
            <button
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

<!--  <AppContextMenu :closeOnMouseLeave="false" />-->
<!--  <AppContextMenu :closeOnMouseLeave="true" :leaveDelay="300" />-->
  <AppContextMenu
      v-if="contextMenu.show"
      :closeOnMouseLeave="false"
      :useRadiusCheck="true"
      :radius="40"
  />

</template>

<script setup lang="ts">

import { ref }                from 'vue'
import draggable              from 'vuedraggable'

import AppContextMenu         from '@/components/AppContextMenu.vue'

import { useTodoStore }       from '@/composables/useTodoStore.ts'

const {
  contextMenu,
  openMenu,
  saveToLocalStorage,
  selectedList

}                             = useTodoStore()

const newTodoText = ref('')

const handleAddTodo = () => {
  if (!newTodoText.value.trim() || !selectedList.value) return

  // Wir pushen direkt in das Array der selectedList - nested
  selectedList.value.todos.push({
    id: Date.now().toString(),
    text: newTodoText.value.trim(),
    isDone: false
  })

  newTodoText.value = ''
  saveToLocalStorage()
}

// Die Funktionen, die das Menü auslösen soll
const handleDeleteTodo = (id: string) => {
  if (!selectedList.value) return
  selectedList.value.todos = selectedList.value.todos.filter(t => t.id !== id)
  saveToLocalStorage()
}

const handleEditTodo = (todo: any) => {
  console.log("Editieren gestartet für:", todo.text)
  // Hier kommt gleich die startEditing Logik rein
}

// Der zentrale Handler für das Menü
const handleTodoMenu = (e: MouseEvent, todo: any) => {
  openMenu(e, [
    {
      label: 'Bearbeiten',
      action: () => handleEditTodo(todo)
    },
    {
      label: 'Löschen',
      variant: 'danger',
      action: () => handleDeleteTodo(todo.id)
    }
  ], true)
}
</script>

<style scoped>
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
.title-row h1.is-inactive {
  text-decoration: line-through;
}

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

.is-done-text {
  text-decoration: line-through;
  color: var(--text-muted);
}

.todo-list {
  padding-top: var(--spacing-l);
  padding-right: var(--spacing-l);
}

.todo-row {
  padding: var(--spacing-s) var(--spacing-m);
  border-bottom: 1px solid #f1f5f9;
  transition: background-color 0.2s;
  margin-top: var(--spacing-xs);
  transition: padding-left 0.2s ease, background-color 0.2s ease;
}

.todo-row:hover {
  background-color: #f8fafc;
  padding-left: 18px;
}

body.sortable-drag-view * {
  cursor: grabbing !important;
}

/* Das Element, das gerade physisch bewegt wird */
.sortable-drag {
  cursor: grabbing !important;
  opacity: 1;
  background-color: #ffffff !important;
  box-shadow: 0 15px 30px rgba(0, 0, 0, 0.1);
  transform: rotate(1.5deg); /* Subtiler Effekt für das "Anheben" */
}

/* Der Platzhalter im Hintergrund */
.sortable-ghost {
  opacity: 0.2;
  background-color: var(--accent-blue) !important;
  border: 2px dashed var(--accent-blue);
}

.sortable-chosen {
  cursor: grabbing !important;
  transform: scale(1.02); /* Minimales Vergrößern signalisiert "gelöst" */
  transition: transform 0.1s ease-out; /* cursor grabbing erst wenn funktionailtät auch freigeschaltet + puffer */
}

.custom-checkbox-container,
.menu-trigger-btn {
  cursor: default !important;
}

/* Verhindert Text-Markierung während des Wartens auf den Delay */
.todo-row {
  user-select: none;
  -webkit-user-select: none;
  display: flex;            /* Aktiviert Flexbox */
  align-items: center;      /* Zentriert Checkbox und Icon vertikal auf einer Linie */
  justify-content: space-between; /* Drückt die Checkbox nach links und das Icon nach ganz rechts */
  min-height: 48px;         /* Verhindert "Hüpfen" bei unterschiedlichen Texthöhen */
  gap: 12px;                /* Abstand zwischen Text und Icon, falls der Text sehr lang wird */
}

/* Container für die Checkbox */
.custom-checkbox-container {
  display: flex;
  align-items: center;
  cursor: pointer;
  position: relative;
  user-select: none;
}

.custom-checkbox-container input {
  position: absolute;
  opacity: 0;
  cursor: pointer;
  height: 0;
  width: 0;
}

/* Das Quadrat (Checkmark) */
.checkmark {
  height: 20px;
  width: 20px;
  background-color: #fff;
  border: 2px solid #e2e8f0;
  border-radius: 6px;
  margin-right: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease-in-out;
}

/* Hover-Effekt auf dem Quadrat */
.custom-checkbox-container:hover input ~ .checkmark {
  border-color: var(--accent-blue);
}

/* Wenn die Checkbox aktiv ist */
.custom-checkbox-container input:checked ~ .checkmark {
  background-color: var(--accent-dark);
  border-color: var(--accent-dark);
}

/* Das Häkchen (ein kleiner weißer Winkel oder Punkt) */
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

/* Häkchen anzeigen, wenn gecheckt */
.custom-checkbox-container input:checked ~ .checkmark:after {
  display: block;
}

/* Der Text */
.todo-text {
  font-size: 1rem;
  color: var(--text-main);
  transition: all 0.2s;
}

.todo-text.is-done {
  color: #94a3b8; /* Slate 400 */
  text-decoration: line-through;
}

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
}

.todo-row:hover .menu-trigger-btn {
  opacity: 1;
}

.menu-trigger-btn:hover {
  background-color: #f1f5f9;
  color: var(--text-main);
}

.todo-content {
  display: flex;
  align-items: center;
  flex: 1;
  min-height: 24px; /* Verhindert vertikales Springen */
}

.inline-edit-input {
  /* Die Checkbox ist im Edit-Mode weg, also brauchen wir den Platzhalter */
  margin-left: 36px;
  flex: 1;
  font-family: inherit;
  font-size: 1rem;
  border: none;
  border-bottom: 2px solid var(--accent-blue);
  background: transparent;
  outline: none;
  padding: 0;
  color: var(--text-main);
}

</style>
