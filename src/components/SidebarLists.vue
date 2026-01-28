<template>
  <div class="sidebar-wrapper">
    <div class="list-section">
      <div class="sidebar-header">
        <h3>ToDo Listen ({{ activeLists?.length || 0 }})</h3>
        <button @click="handleCreateList" class="add-btn">+</button>
      </div>

      <draggable
          v-model="activeLists"
          group="lists-group"
          item-key="id"
          handle=".drag-handle"
          ghost-class="ghost"
          class="drag-area"
          filter=".sidebar-inline-edit"
          :prevent-on-filter="false"
      >
        <template #item="{ element }">
          <div
              class="list-item"
              :class="{ 'is-selected': selectedListId === element.id }"
              @click="store.selectList(element.id)"
              @contextmenu.prevent="handleListMenu($event, element)"
          >
            <span class="drag-handle">⠿</span>

            <div class="title-container">
              <input
                  v-if="editingId === element.id"
                  v-model="editBuffer"
                  class="sidebar-inline-edit"
                  :class="{ 'input-error': errorId === element.id }"
                  @keyup.enter="finishListEdit(element)"
                  @blur="finishListEdit(element)"
                  @keyup.esc="store.cancelEdit()"
                  @click.stop
                  v-focus
              />
              <div v-else class="title-row">
                <span class="title">{{ element.title }}</span>
                <span v-if="element.isActive" class="todo-counter">
                  {{ getTodoCount(element) }}
                </span>
              </div>
            </div>

            <button
                v-if="editingId !== element.id"
                class="menu-trigger"
                @click.stop="handleListMenu($event, element)"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
              </svg>
            </button>
          </div>
        </template>
      </draggable>
    </div>

    <div class="list-section">
      <div class="sidebar-header">
        <h3>Archiv ({{ inactiveLists?.length || 0 }})</h3>
      </div>

      <draggable
          v-model="inactiveLists"
          group="lists-group"
          item-key="id"
          handle=".drag-handle"
          ghost-class="ghost"
          class="drag-area"
          filter=".sidebar-inline-edit"
          :prevent-on-filter="false"
      >
        <template #item="{ element }">
          <div
              class="list-item is-done"
              :class="{ 'is-selected': selectedListId === element.id }"
              @click="store.selectList(element.id)"
              @contextmenu.prevent="handleListMenu($event, element)"
          >
            <span class="drag-handle">⠿</span>
            <div class="title-container">
              <input
                  v-if="editingId === element.id"
                  v-model="editBuffer"
                  class="sidebar-inline-edit"
                  @keyup.enter="finishListEdit(element)"
                  @blur="finishListEdit(element)"
                  @keyup.esc="store.cancelEdit()"
                  @click.stop
                  v-focus
              />
              <span v-else class="title">{{ element.title }}</span>
            </div>
            <button
                v-if="editingId !== element.id"
                class="menu-trigger"
                @click.stop="handleListMenu($event, element)"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
              </svg>
            </button>
          </div>
        </template>
      </draggable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, toRefs } from 'vue'
import draggable from 'vuedraggable'
import { useTodoStore, type TodoList } from '../composables/useTodoStore.ts'

const store = useTodoStore()
const { activeLists, inactiveLists, selectedListId, editingId, editBuffer, lists } = toRefs(store)

const vFocus = {
  mounted: (el: HTMLElement) => el.focus()
}

const handleCreateList = () => {
  // 1. Temporäre ID erstellen
  const tempId = Date.now().toString();

  // 2. Neue Liste direkt in den Store pushen (unten anfügen oder oben)
  lists.value.push({
    id: tempId,
    title: '', // Erstmal leer
    isActive: true,
    todos: []
  });

  // 3. Sofort in den Editiermodus für diese ID springen
  store.startEdit(tempId, '');
}

const handleListMenu = (e: MouseEvent, list: TodoList) => {
  store.openMenu(e, [
    { label: 'Umbenennen', action: () => store.startEdit(list.id, list.title) },
    {
      label: list.isActive ? 'Archivieren' : 'Reaktivieren',
      action: () => {
        list.isActive = !list.isActive
        store.saveToLocalStorage()
      }
    },
    {
      label: 'Löschen',
      variant: 'danger',
      action: () => {
        if (confirm(`Liste "${list.title}" wirklich löschen?`)) {
          lists.value = lists.value.filter((l: TodoList) => l.id !== list.id)
          if (selectedListId.value === list.id && lists.value[0]) {
            selectedListId.value = lists.value.length > 0 ? lists.value[0].id : null
          }
          store.saveToLocalStorage()
        }
      }
    }
  ])
}

const finishListEdit = (list: TodoList) => {
  const trimmedText = editBuffer.value.trim();
  const isNewList = list.title === ''; // Wenn der Titel leer war, kam sie frisch vom "+"-Button

  if (trimmedText === '') {
    if (isNewList) {
      // Löschen, da noch nie ein Name existierte
      lists.value = lists.value.filter(l => l.id !== list.id);
      store.cancelEdit();
    } else {
      // Bestehende Liste: Fehler anzeigen & Edit NICHT beenden
      triggerBounce(list.id);
      // Wir setzen den Buffer zurück auf den alten Namen,
      // damit der User nicht raten muss, was da stand
      editBuffer.value = list.title;
    }
  } else {
    // Alles okay, speichern
    list.title = trimmedText;
    store.applyEdit(() => {}); // Schließt den Modus
  }
};

// Kleiner Helfer für den visuellen Effekt
const errorId = ref<string | null>(null);
const triggerBounce = (id: string) => {
  errorId.value = id;
  setTimeout(() => {
    errorId.value = null;
  }, 500); // Dauer der Animation
};

const getTodoCount = (list: TodoList) => {
  const total = list.todos.length;
  const done = list.todos.filter(t => t.isDone).length;
  return `(${done}/${total})`;
};

onMounted(() => {
  store.loadFromLocalStorage()
})
</script>

<style scoped>
/* DEIN ORIGINALES STYLING */
.sidebar-wrapper {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 10px;
  height: 100%;
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.drag-area {
  min-height: 40px;
}

.list-item {
  display: flex;
  align-items: center;
  padding: 12px;
  background: var(--bg-main);
  margin-bottom: 6px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 48px;
}

.list-item:hover {
  background: var(--accent-hover);
}

.list-item.is-selected {
  background-color: var(--accent-dark);
  border-color: var(--accent-dark);
  color: #ffffff;
  box-shadow: 0 4px 10px rgba(37, 99, 235, 0.2);
  transform: scale(1.02);
}

.is-done {
  background: #f3f4f6;
  color: #9ca3af;
}

.is-done .title {
  text-decoration: line-through;
}

/* DRAG HANDLE & MENU TRIGGER */
.drag-handle {
  cursor: grab;
  margin-right: 12px;
  color: #ccc;
  user-select: none;
  flex-shrink: 0;
}

.menu-trigger {
  opacity: 0;
  background: none;
  border: none;
  padding: 4px;
  cursor: pointer;
  color: inherit; /* Nimmt Weiß bei Selektion, Grau sonst */
  display: flex;
  align-items: center;
  border-radius: 4px;
  flex-shrink: 0;
  transition: opacity 0.2s;
}

.list-item:hover .menu-trigger {
  opacity: 1;
}

/* CONTENT ZONE */
.title-container {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
}

.title-row {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 8px; /* Kleiner Abstand zwischen Name und Zähler */
}

.title {
  flex: 1; /* Nimmt den restlichen Platz ein und schiebt den Counter nach rechts */
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.todo-counter {
  font-size: 0.75rem; /* Etwas kleiner als der Name */
  opacity: 0.5;      /* Schön dezent */
  font-weight: 500;
  letter-spacing: 0.02em;
  flex-shrink: 0;    /* Verhindert, dass der Zähler zusammengedrückt wird */
  margin-right: 4px; /* Kleiner Puffer zum Drei-Punkte-Icon */
  font-variant-numeric: tabular-nums; /* Ziffern stehen immer untereinander */
}

.is-selected .todo-counter {
  opacity: 0.8;
  color: #ffffff;
}

.sidebar-inline-edit {
  width: 100%;
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--accent-blue);
  color: inherit;
  font-family: inherit;
  font-size: inherit;
  outline: none;
  padding: 0;
}

.is-selected .sidebar-inline-edit {
  border-bottom-color: white;
}

/* PLUS BUTTON ORIGINAL */
.add-btn {
  background: var(--bg-main);
  font-size: 1.2rem;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  width: 30px;
  height: 30px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.add-btn:hover {
  background: var(--accent-dark);
  color: #fff;
}

.ghost {
  opacity: 0.5;
  background: #c8ebfb;
}

.input-error {
  border-bottom: 2px solid var(--brand-danger, #ef4444) !important;
  animation: bounce 0.4s ease;
}

@keyframes bounce {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-3px); }
  75% { transform: translateX(3px); }
}

</style>
