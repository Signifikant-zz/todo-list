<template>
  <div
      class="todo-item-container"
      :class="{ 'is-top-level': isTopLevel }"
  >
    <div
        class="todo-row"
        :class="{'is-active-context': contextMenu.activeItem === item}"
        @contextmenu.prevent="onContextMenu($event, item)"
    >
      <div class="checkbox-area">
        <label class="custom-checkbox-container">
          <input
              type="checkbox"
              v-model="item.isDone"
              :class="{ 'is-indeterminate': item.isIndeterminate }"
              @change="itemService.handleCheckboxChange(item)"
          />
          <span class="checkmark"></span>
        </label>
      </div>

      <div class="content-area">
        <input
            v-if="editingId === item.id"
            v-model="editBuffer"
            class="app-inline-input"
            @keyup.enter="onFinishEdit"
            @blur="onFinishEdit"
            @keyup.esc="onCancel"
            v-focus
        />
        <span
            v-else
            class="todo-text"
            :class="{ 'is-done': item.isDone }"
            @dblclick="listService.startEdit(item.id, item.text)"
        >
          {{ item.text }}
        </span>
      </div>

      <button
          v-if="editingId !== item.id"
          class="menu-trigger-btn"
          @click.stop="onContextMenu($event, item)"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="grey">
          <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
        </svg>
      </button>
    </div>

    <div class="sub-todos-wrapper">
      <draggable
          v-model="item.subTodos"
          group="nested-todos"
          item-key="id"
          handle=".todo-row"
          :swap-threshold="0.7"
          :invert-swap="true"
          :animation="200"
          ghost-class="sortable-ghost"
          @start="listService.setDragging(true)"
          @end="listService.setDragging(false)"
          @change="itemService.handleTodoDrag()"
      >
        <template #item="{ element }">
          <TodoItemRow :item="element" :is-top-level="false" />
        </template>
      </draggable>
    </div>
  </div>
</template>

<script setup lang="ts">
import draggable              from 'vuedraggable'

import type { TodoItem }      from '@/types/todo'

import { useContextMenu }     from '@/composables/useContextMenu'
import { useTodoLists }       from '@/composables/useTodoLists'
import { useTodoItems }       from '@/composables/useTodoItems'

const props                   = defineProps<{ item: TodoItem, isTopLevel?: boolean }>()

const listService             = useTodoLists()
const itemService             = useTodoItems()

const {
  openContextMenu,
  contextMenu
}                             = useContextMenu()

const { editingId, selectedListId, editBuffer } = listService

const onFinishEdit = () => {
  const trimmed = editBuffer.value.trim();

  if (!trimmed) {
    if (props.item.text === '') {
      // Es war ein brandneues, noch leeres Unter-Todo -> Still löschen
      itemService.deleteItemImmediately(props.item)
    }
    // Bei bestehenden Todos: Einfach Modus schließen, alter Text bleibt
    listService.cancelEdit()
  } else {
    // Normales Speichern
    listService.applyEdit((newText) => {
      props.item.text = newText
    })
  }
};

const onCancel = () => {
  if (props.item.text === '') {
    // Auch beim Drücken von ESC: Wenn es neu & leer war, weg damit
    itemService.deleteItemImmediately(props.item)
  }
  listService.cancelEdit()
}

const onContextMenu = (e: MouseEvent, item: TodoItem) => {
  openContextMenu(e, [
    {
      label: 'Unteraufgabe hinzufügen',
      action: () => {
        itemService.addSubTodo(item.id)
      }
    },
    {
      label: 'Bearbeiten',
      action: () => listService.startEdit(item.id, item.text)
    },
    {
      label: 'Löschen', variant: 'danger',
      action: () => {
        if (selectedListId.value) itemService.deleteItemWithUndo(item);
      }
    }
  ], item)
}
</script>

<style scoped>
@import "@/assets/styles/todo-item.css";
</style>
