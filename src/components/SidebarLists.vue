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
      >
        <template #item="{ element }">
          <div
              class="list-item"
              :class="{ 'is-selected': selectedListId === element.id }"
              @click="store.selectList(element.id)"
          >
            <span class="drag-handle">⠿</span>
            <span class="title">{{ element.title }}</span>
          </div>
        </template>
      </draggable>
    </div>

    <div class="list-section">
      <div class="sidebar-header">
        <h3>Erledigt ({{ inactiveLists?.length || 0 }})</h3>
      </div>

      <draggable
          v-model="inactiveLists"
          group="lists-group"
          item-key="id"
          handle=".drag-handle"
          ghost-class="ghost"
          class="drag-area"
      >
        <template #item="{ element }">
          <div
              class="list-item is-done"
              :class="{ 'is-selected': selectedListId === element.id }"
              @click="store.selectList(element.id)"
          >
            <span class="drag-handle">⠿</span>
            <span class="title">{{ element.title }}</span>
          </div>
        </template>
      </draggable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, toRefs } from 'vue'
import draggable from 'vuedraggable'
import { useTodoStore } from '../composables/useTodoStore.ts'

// Wir speichern den gesamten Store in einer Variable,
// um die Reaktivität der Computed-Setter (get/set) zu erhalten.
const store = useTodoStore()

// auto unwrapping im template funktioniert nur wenn refs auf erster ebene einer datenstruktur. toRefs() hilft / destrukturiert die Variablen
const { activeLists, inactiveLists, selectedListId } = toRefs(store)

const handleCreateList = () => {
  const name = prompt('Name der Liste?')
  if (name) store.addNewList(name)
}

onMounted(() => {
  store.loadFromLocalStorage()
})
</script>

<style scoped>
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
  border: 1px dashed transparent;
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

.drag-handle {
  cursor: grab;
  margin-right: 12px;
  color: #ccc;
  user-select: none;
}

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
</style>
