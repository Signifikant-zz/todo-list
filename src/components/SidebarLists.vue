<template>
  <div class="sidebar-layout-wrapper" ref="sidebarRef" :class="{ 'is-resizing-active': isResizingH }">
    <section
        class="list-section active-pane"
        :class="{ 'is-collapsed-pane': !isActiveExpanded, 'no-transition': isResizingH }"
        :style="isActiveExpanded
          ? (isArchiveExpanded ? { flex: `0 0 ${activeHeight}px` } : { flex: '1 1 0%' })
          : { flex: '0 0 64px' }"
    >
      <draggable
          v-model="activeLists"
          group="lists-group"
          item-key="id"
          :handle="isActiveExpanded ? '.drag-handle' : 'none'"
          :draggable="isActiveExpanded ? '.list-item' : 'none'"
          :move="checkMove"
          :force-fallback="true"
          :fallback-on-body="true"
          :animation="200"
          ghost-class="ghost"
          class="drag-container-flex"
          filter=".app-inline-input"
          :prevent-on-filter="false"
          @start="onDragStart"
          @end="onDragEnd"
          @change="onDragChange"
      >
        <template #header>
          <div
              class="sidebar-header active-header no-drag"
              @click="toggleActiveLists"
              :class="{ 'is-locked': isSelectedInActive && isActiveExpanded }"
          >
            <h3>
              <span class="chevron" :class="{ 'is-rotated': isActiveExpanded }">▶</span>
              ToDo Listen ({{ activeLists?.length || 0 }})
            </h3>
            <button @click.stop="handleCreateList" class="add-btn">+</button>
          </div>
        </template>

        <template #item="{ element }">
          <div
              v-show="isActiveExpanded"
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
                  class="app-inline-input"
                  @blur="finishListEdit(element)"
                  @keyup.enter="finishListEdit(element)"
                  v-focus
              />
              <div v-else class="title-row">
                <span class="title">{{ element.title }}</span>
                <span class="todo-counter">{{ getTodoCount(element) }}</span>
              </div>
            </div>
            <button v-if="editingId !== element.id" class="menu-trigger" @click.stop="handleListMenu($event, element)">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
              </svg>
            </button>
          </div>
        </template>
        <template #footer>
          <div v-if="!isActiveExpanded || activeLists.length === 0" class="drop-placeholder"></div>
        </template>
      </draggable>
    </section>

    <div
        v-if="isActiveExpanded && isArchiveExpanded"
        class="resizer-h"
        :class="{ 'is-resizing': isResizingH }"
        @mousedown="startResizeH"
    ></div>

    <section
        class="list-section archive-pane"
        :class="{ 'is-collapsed-pane': !isArchiveExpanded, 'no-transition': isResizingH }"
        :style="isArchiveExpanded ? { flex: '1 1 0%' } : { flex: '0 0 64px' }"
    >
      <draggable
          v-model="inactiveLists"
          group="lists-group"
          item-key="id"
          :handle="isArchiveExpanded ? '.drag-handle' : 'none'"
          :draggable="isArchiveExpanded ? '.list-item' : 'none'"
          :move="checkMove"
          :force-fallback="true"
          :fallback-on-body="true"
          :animation="200"
          ghost-class="ghost"
          class="drag-container-flex"
          @start="onDragStart"
          @end="onDragEnd"
          @change="onDragChange"
      >
        <template #header>
          <div
              class="sidebar-header archive-header no-drag"
              @click="toggleArchive"
              :class="{ 'is-locked': isSelectedInArchive && isArchiveExpanded }"
          >
            <h3>
              <span class="chevron" :class="{ 'is-rotated': isArchiveExpanded }">▶</span>
              Archiv ({{ inactiveLists?.length || 0 }})
            </h3>
          </div>
        </template>

        <template #item="{ element }">
          <div v-show="isArchiveExpanded" class="list-item is-done" :class="{ 'is-selected': selectedListId === element.id }" @click="store.selectList(element.id)" @contextmenu.prevent="handleListMenu($event, element)">
            <span class="drag-handle">⠿</span>
            <div class="title-container"><span class="title">{{ element.title }}</span></div>
            <button class="menu-trigger" @click.stop="handleListMenu($event, element)">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
              </svg>
            </button>
          </div>
        </template>
        <template #footer>
          <div v-if="!isArchiveExpanded || inactiveLists.length === 0" class="drop-placeholder"></div>
        </template>
      </draggable>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, useTemplateRef, computed } from 'vue'
import draggable from 'vuedraggable'
import { useTodoStore, type TodoList } from '../composables/useTodoStore.ts'

const store = useTodoStore()
// Einfach direkt destrukturieren, da es jetzt ein flaches Objekt mit Refs ist
const { activeLists, inactiveLists, selectedListId, editingId, editBuffer, lists, isArchiveExpanded, isActiveExpanded } = store

const sidebarRef = useTemplateRef<HTMLElement>('sidebarRef')
const activeHeight = ref(350)
const isResizingH = ref(false)

const onDragStart = () => { document.body.classList.add('is-dragging-active'); }
const onDragEnd = () => { document.body.classList.remove('is-dragging-active'); }

const isSelectedInActive = computed(() => activeLists.value?.some(l => l.id === selectedListId.value))
const isSelectedInArchive = computed(() => inactiveLists.value?.some(l => l.id === selectedListId.value))

const toggleActiveLists = () => {
  if (isActiveExpanded.value && isSelectedInActive.value) return;
  isActiveExpanded.value = !isActiveExpanded.value;
  if (!isActiveExpanded.value && !isArchiveExpanded.value) isArchiveExpanded.value = true;
};

const toggleArchive = () => {
  if (isArchiveExpanded.value && isSelectedInArchive.value) return;
  isArchiveExpanded.value = !isArchiveExpanded.value;
  if (!isArchiveExpanded.value && !isActiveExpanded.value) isActiveExpanded.value = true;
};

const checkMove = (evt: any) => !evt.relatedContext.element?.classList?.contains('no-drag');

const startResizeH = () => {
  isResizingH.value = true;
  document.addEventListener('mousemove', onMouseMoveH);
  document.addEventListener('mouseup', stopResizeH);
  document.body.style.userSelect = 'none';
  document.body.style.cursor = 'row-resize';
}

const onMouseMoveH = (e: MouseEvent) => {
  if (!isResizingH.value || !sidebarRef.value) return
  const rect = sidebarRef.value.getBoundingClientRect()
  activeHeight.value = Math.min(Math.max(200, e.clientY - rect.top), rect.height - 60)
}

const stopResizeH = () => {
  isResizingH.value = false
  localStorage.setItem('sidebarActiveHeight', activeHeight.value.toString())
  document.removeEventListener('mousemove', onMouseMoveH)
  document.removeEventListener('mouseup', stopResizeH)
  document.body.style.userSelect = ''
  document.body.style.cursor = ''
}

const handleCreateList = () => {
  if (!isActiveExpanded.value) toggleActiveLists()
  const tempId = Date.now().toString()
  lists.value.push({ id: tempId, title: '', isActive: true, todos: [] })
  store.startEdit(tempId, '')
}

const finishListEdit = (list: TodoList) => {
  const text = editBuffer.value.trim()
  if (!text) {
    if (list.title === '') lists.value = lists.value.filter(l => l.id !== list.id)
    store.cancelEdit()
  } else {
    list.title = text; store.applyEdit(() => {})
  }
}

const getTodoCount = (list: TodoList) => `(${list.todos.filter(t => t.isDone).length}/${list.todos.length})`

const onDragChange = (event: any) => {
  if (event.added) {
    const list = event.added.element as TodoList
    list.isActive = !inactiveLists.value.some(l => l.id === list.id)
    if (list.id === selectedListId.value) {
      if (list.isActive) isActiveExpanded.value = true;
      else isArchiveExpanded.value = true;
    }
    store.saveToLocalStorage()
  }
}

const handleListMenu = (e: MouseEvent, list: TodoList) => {
  store.openMenu(e, [
    { label: 'Umbenennen', action: () => store.startEdit(list.id, list.title) },
    { label: list.isActive ? 'Archivieren' : 'Reaktivieren', action: () => { list.isActive = !list.isActive; store.saveToLocalStorage() } },
    {
      label: 'Löschen',
      variant: 'danger',
      action: () => store.deleteWithUndo('list', list)
    }
  ])
}

onMounted(() => {
  store.loadFromLocalStorage()
  const saved = localStorage.getItem('sidebarActiveHeight')
  if (saved) activeHeight.value = Number(saved)
  if (isSelectedInActive.value) isActiveExpanded.value = true
  else if (isSelectedInArchive.value) isArchiveExpanded.value = true
  if (!isActiveExpanded.value && !isArchiveExpanded.value) isActiveExpanded.value = true
})

onUnmounted(() => {
  document.removeEventListener('mousemove', onMouseMoveH)
  document.removeEventListener('mouseup', stopResizeH)
})
</script>

<style scoped>
.sidebar-layout-wrapper { display: flex; flex-direction: column; height: 100%; overflow: hidden; background: var(--bg-sidebar); }
.list-section { display: flex; flex-direction: column; min-height: 0; transition: flex 0.5s ease, background-color 0.5s ease; position: relative; overflow: hidden; }
.no-transition { transition: none !important; }

.drag-container-flex {
  flex: 1; display: flex; flex-direction: column; min-height: 0;
  border-radius: 8px; margin: 0 4px; border: 2px dashed transparent;
  transition: background-color 0.2s ease; overflow-y: auto;
}

.is-collapsed-pane .drag-container-flex { overflow: hidden !important; }
.is-collapsed-pane .drag-container-flex:has(.ghost) { background-color: var(--accent-hover); border-color: rgba(59, 130, 246, 0.4); }
.list-section:not(.is-collapsed-pane) .drag-container-flex { border-color: transparent; background-color: transparent; }
.is-collapsed-pane { overflow: visible; }
.sidebar-header { display: flex; justify-content: space-between; align-items: center; padding: 15px 14px 10px 14px; flex-shrink: 0; cursor: pointer; }
.sidebar-header h3 { font-size: 1.1rem; font-weight: 600; color: var(--text-main); margin: 0; display: flex; align-items: center; }
.sidebar-header.is-locked { cursor: default; }
.sidebar-header.is-locked .chevron { opacity: 0.2; }

/* RESIZER KORREKTUR */
.resizer-h {
  flex: 0 0 8px;
  cursor: row-resize;
  height: 8px;
  background: var(--bg2);
  z-index: 10;
  border-top: 1px solid var(--border-color);
  border-bottom: 1px solid var(--border-color);
}

.resizer-h:hover, .resizer-h.is-resizing {
  background: var(--resizer-hover-color);
}

/* LIST ITEMS */
.list-item { display: flex; align-items: center; padding: 12px; background: var(--bg-main); margin-bottom: 6px; border-radius: 6px; border: 1px solid var(--border-color); cursor: pointer; position: relative; }
.list-item:hover { background: var(--accent-hover); }

/* SELEKTIERTER ZUSTAND */
.list-item.is-selected { background-color: var(--accent-dark); border-color: var(--accent-dark); color: #ffffff; }

/* Counter & Icon Farbe bei Selektion anpassen */
.list-item.is-selected .todo-counter {
  color: #ffffff;
  opacity: 0.85;
}

.list-item.is-selected .menu-trigger {
  color: #ffffff;
  color: #ffffff;
}

.is-collapsed-pane .drag-container-flex :deep(.ghost) { display: none !important; }
.ghost { opacity: 0.4; background: var(--accent-blue) !important; border: 1px dashed var(--accent-dark) !important; border-radius: 6px; }

.drag-handle { cursor: grab; margin-right: 12px; color: #ccc; flex-shrink: 0; }

/* MENU TRIGGER */
.menu-trigger { opacity: 0; background: none; border: none; cursor: pointer; color: inherit; transition: opacity 0.2s; flex-shrink: 0; }
.list-item:hover .menu-trigger { opacity: 0.6; }
.menu-trigger:hover { opacity: 1 !important; }

.title-container { flex: 1; min-width: 0; display: flex; align-items: center; }
.title-row { display: flex; align-items: center; width: 100%; gap: 8px; }
.title { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.todo-counter { font-size: 0.75rem; opacity: 0.5; transition: color 0.2s, opacity 0.2s; }

.add-btn { background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 4px; width: 28px; height: 28px; cursor: pointer; }
.chevron { display: inline-block; transition: transform 0.2s; margin-right: 8px; font-size: 0.7rem; }
.chevron.is-rotated { transform: rotate(90deg); }
.drop-placeholder { min-height: 20px; flex: 1; }
</style>

<style>
body.is-dragging-active { user-select: none !important; -webkit-user-select: none; }


.sidebar-layout-wrapper .app-inline-input {
  padding: 4px 8px;
  font-size: 0.95rem;
}
</style>
