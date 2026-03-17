<template>
  <div class="sidebar-layout-wrapper" ref="sidebarRef" :class="{ 'is-resizing-active': isResizingH }">
    <section
        class="list-section active-pane"
        :class="{ 'is-collapsed-pane': !isActiveExpanded, 'no-transition': isResizingH }"
        :style="isActiveExpanded
          ? (isArchiveExpanded
              ? { height: `${activeHeight}px`, flex: '0 0 auto' }
              : { height: '100%', flex: '1 1 auto' }) /* Nimmt alles ein, wenn Archiv zu */
          : { height: '64px', flex: '0 0 auto' }"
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
          @change="handleListDrag"
      >
        <template #header>
          <div
              class="sidebar-header active-header no-drag"
              @click="toggleActiveLists"
          >
            <h3
              :class="{ 'is-locked': isSelectedInActive && isActiveExpanded }"
            >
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
              :class="{ 'is-selected': selectedListId === element.id, 'is-active-context': contextMenu.activeItem === element }"
              @click="selectList(element.id)"
              @contextmenu.prevent="openListContextMenu($event, element)"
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
                <span class="todo-counter">{{ getListProgress(element) }}</span>
              </div>
            </div>
            <button v-if="editingId !== element.id" class="menu-trigger" @click.stop="openListContextMenu($event, element)">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
              </svg>
            </button>
          </div>
        </template>
        <template #footer>
          <div v-if="!isActiveExpanded || activeLists.length === 0" class="spacer"></div>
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
        :style="isArchiveExpanded
          ? (isActiveExpanded
              ? { height: `calc(100% - ${activeHeight}px - 8px)`, flex: '0 0 auto' }
              : { height: '100%', flex: '1 1 auto' }) /* Nimmt alles ein, wenn Oben zu */
          : { height: '64px', flex: '0 0 auto' }"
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
          @change="handleListDrag"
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
          <div
            v-show="isArchiveExpanded"
            class="list-item is-done"
            :class="{ 'is-selected': selectedListId === element.id, 'is-active-context': contextMenu.activeItem === element }"
            @click="selectList(element.id)"
            @contextmenu.prevent="openListContextMenu($event, element)"
          >
            <span class="drag-handle">⠿</span>
            <div class="title-container">
              <span class="title">{{ element.title }}</span>
              <span class="todo-counter">{{ getListProgress(element) }}</span>
            </div>
            <button class="menu-trigger" @click.stop="openListContextMenu($event, element)">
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
import {
  ref,
  onMounted,
  onUnmounted,
  useTemplateRef
}                             from 'vue'
import draggable              from 'vuedraggable'

import { useTodoStore }       from '@/composables/useTodoStore'
import { useContextMenu }     from '@/composables/useContextMenu'

const { contextMenu }         = useContextMenu()

const store                   = useTodoStore()

// Funktionen einfach so rausnehmen
const {
  handleCreateList,
  toggleActiveLists,
  selectList,
  finishListEdit,
  getListProgress,
  toggleArchive,
  openListContextMenu,
  handleListDrag
} = store

const activeLists             = store.activeLists
const inactiveLists           = store.inactiveLists
const selectedListId          = store.selectedListId
const editingId               = store.editingId
const editBuffer              = store.editBuffer
const isActiveExpanded        = store.isActiveExpanded
const isArchiveExpanded       = store.isArchiveExpanded
const isSelectedInActive      = store.isSelectedInActive
const isSelectedInArchive     = store.isSelectedInArchive

const sidebarRef              = useTemplateRef<HTMLElement>('sidebarRef')
const activeHeight            = ref(350)
const isResizingH             = ref(false)

const onDragStart             = () => {
  document.body.classList.add('is-dragging-active');
}

const onDragEnd               = () => {
  document.body.classList.remove('is-dragging-active');
}

const checkMove               = (evt: any) =>
    !evt.relatedContext.element?.classList?.contains('no-drag');

const startResizeH            = () => {
  isResizingH.value = true;
  document.addEventListener('mousemove', onMouseMoveH);
  document.addEventListener('mouseup', stopResizeH);
  document.body.style.userSelect = 'none';
  document.body.style.cursor = 'row-resize';
}

const onMouseMoveH = (e: MouseEvent) => {
  if (!isResizingH.value || !sidebarRef.value) return

  const rect = sidebarRef.value.getBoundingClientRect()
  const totalHeight = rect.height
  const minActiveHeight = 200 // Mindesthöhe für die obere Liste (optional)
  const minArchiveHeight = 120
  const resizerHeight = 8

  // Die neue Höhe für den oberen Teil darf maximal:
  // Gesamthöhe - Platz fürs Archiv - Platz für Resizer sein
  const maxHeight = totalHeight - minArchiveHeight - resizerHeight

  // Wir begrenzen activeHeight zwischen einem sinnvollen Minimum und dem berechneten Maximum
  activeHeight.value = Math.min(Math.max(minActiveHeight, e.clientY - rect.top), maxHeight)
}

const stopResizeH             = () => {
  isResizingH.value = false
  localStorage.setItem('sidebarActiveHeight', activeHeight.value.toString())
  document.removeEventListener('mousemove', onMouseMoveH)
  document.removeEventListener('mouseup', stopResizeH)
  document.body.style.userSelect = ''
  document.body.style.cursor = ''
}

onMounted(() => {
  store.loadFromLocalStorage()
  const saved = localStorage.getItem('sidebarActiveHeight')
  if (saved) activeHeight.value = Number(saved)

  store.initSidebarState()
})

onUnmounted(() => {
  document.removeEventListener('mousemove', onMouseMoveH)
  document.removeEventListener('mouseup', stopResizeH)
})
</script>

<style scoped>
.sidebar-layout-wrapper { display: flex; flex-direction: column; height: 100%; overflow: hidden; background: var(--bg-sidebar); }

.list-section {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  flex-grow: 0;
  min-height: 0;
  transition: height 0.5s ease, flex 0.5s ease, background-color 0.5s ease;
  position: relative;
  overflow: hidden;
}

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

.sidebar-header {
  display: flex;
  order: -1;
  z-index: 5;
  justify-content: space-between;
  align-items: center;
  padding: 15px 14px 10px 14px;
  flex-shrink: 0;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  -moz-user-select: none;
}
.sidebar-header h3 { font-size: 1.1rem; font-weight: 600; color: var(--text-main); margin: 0; display: flex; align-items: center; }
.sidebar-header .is-locked { cursor: default; }
.sidebar-header .is-locked .chevron { opacity: 0.2; }

.resizer-h {
  flex: 0 0 8px;
  cursor: row-resize;
  height: 8px;
  background: var(--bg2);
  z-index: 10;
  /*border-top: 1px solid var(--border-color);
  border-bottom: 1px solid var(--border-color);*/
}

.resizer-h:hover, .resizer-h.is-resizing {
  background: var(--resizer-hover-color);
}

/* LIST ITEMS */
.list-item {
  display: flex;
  order: 1;
  align-items: center;
  padding: 12px;
  background: var(--bg-main);
  margin-bottom: 6px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  user-select: none;
  -webkit-user-select: none;
  cursor: pointer;
  position: relative;
}
.list-item:hover,
.is-active-context {
  background: var(--accent-hover);
}

/* SELEKTIERTER ZUSTAND */
.list-item.is-selected { background-color: var(--accent-dark); border-color: var(--accent-dark); color: #ffffff; }

/* Counter & Icon Farbe bei Selektion anpassen */
.list-item.is-selected .todo-counter {
  color: #ffffff;
  opacity: 0.85;
}

.list-item.is-selected .menu-trigger {
  color: #ffffff;
}

.list-item:hover .menu-trigger,
.is-active-context .menu-trigger {
  opacity: 0.6;
}

.is-collapsed-pane .drag-container-flex :deep(.ghost) { display: none !important; }

.ghost {
  order: 1;
  opacity: 0.4;
  background: var(--accent-blue) !important;
  border: 1px dashed var(--accent-dark) !important;
  height: 45px;
  margin-bottom: 6px;
}
.drag-handle { cursor: grab; margin-right: 12px; color: #ccc; flex-shrink: 0; }

.archive-pane{
  border-top: 1px solid var(--border-color);
}

/* MENU TRIGGER */
.menu-trigger { opacity: 0; background: none; border: none; cursor: pointer; color: inherit; transition: opacity 0.2s; flex-shrink: 0; }

.menu-trigger:hover { opacity: 1 !important; }

.title-container { flex: 1; min-width: 0; display: flex; align-items: center; }

.title-row { display: flex; align-items: center; width: 100%; gap: 8px; }

.title { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.todo-counter { font-size: 0.75rem; opacity: 0.5; transition: color 0.2s, opacity 0.2s; }

.add-btn { background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 4px; width: 28px; height: 28px; cursor: pointer; }

.chevron { display: inline-block; transition: transform 0.2s; margin-right: 8px; font-size: 0.7rem; }

.chevron.is-rotated { transform: rotate(90deg); }

.spacer { flex-grow: 1; min-height: 10px; order: 99}

.is-collapsed-pane .drag-container-flex {
  min-height: 0;
  height: 0;
}

body.is-dragging-active { user-select: none !important; -webkit-user-select: none; }

.sidebar-layout-wrapper .app-inline-input {
  padding: 4px 8px;
  font-size: 0.95rem;
}
</style>
