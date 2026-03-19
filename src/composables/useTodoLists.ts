import { ref, computed }      from 'vue'

import type { TodoList }      from '@/types/todo'
import type { UndoAction }    from '@/types/todo'

import { useContextMenu }     from '@/composables/useContextMenu'
import { useUndoToast }       from '@/composables/useUndoToast'

import  {
  updateTreeStatus,
  ensureSubTodos
}                             from '@/utils/todoHelpers'

// --- GLOBAL STATE (SINGLETON) ---
// Diese Variablen existieren nur einmal in der gesamten App.
const lists = ref<TodoList[]>([])
const selectedListId = ref<string | null>(null)
const isArchiveExpanded = ref(localStorage.getItem('archive_expanded') !== 'false')
const isActiveExpanded = ref(localStorage.getItem('active_lists_expanded') !== 'false')
const editingId = ref<string | null>(null)
const editBuffer = ref('')

// --- UNDO / DELETE STATE ---
// const showUndoToast = ref(false)
// const undoAction = ref<{type: 'list' | 'todo', data: any, parentId?: string, index: number} | null>(null)
// const deleteTimeout = ref<ReturnType<typeof setTimeout> | null>(null)

// --- UI & DRAG STATE (GLOBAL) ---
const isDragging = ref(false)
const activeDropZoneId = ref<string | null>(null)
let dropTimer: ReturnType<typeof setTimeout> | null = null


/**
 * DER STORE
 */
export function useTodoLists() {

  const { openContextMenu }   = useContextMenu()
  const { triggerToast }      = useUndoToast()

  // --- COMPUTED PROPERTIES ---
  const activeLists = computed({
    get: () => lists.value.filter(l => l.isActive),
    set: (newList) => {
      newList.forEach(l => l.isActive = true);
      const inactive = lists.value.filter(l => !l.isActive);
      lists.value = [...newList, ...inactive];
      saveToLocalStorage();
    }
  })

  const inactiveLists = computed({
    get: () => lists.value.filter(l => !l.isActive),
    set: (newList) => {
      newList.forEach(l => l.isActive = false);
      const active = lists.value.filter(l => l.isActive);
      lists.value = [...active, ...newList];
      saveToLocalStorage();
    }
  })

  const selectedList = computed(() => {
    return lists.value.find(l => l.id === selectedListId.value) || null
  })

  // --- PERSISTENZ ---
  const saveToLocalStorage = () => {
    localStorage.setItem('todo-app-lists', JSON.stringify(lists.value))
    if (selectedListId.value) localStorage.setItem('selectedListId', selectedListId.value)
    localStorage.setItem('archive_expanded', isArchiveExpanded.value.toString())
    localStorage.setItem('active_lists_expanded', isActiveExpanded.value.toString())
  }

  const loadFromLocalStorage = () => {
    const savedLists = localStorage.getItem('todo-app-lists')
    if (savedLists) {
      const rawLists: TodoList[] = JSON.parse(savedLists)
      lists.value = rawLists.map(list => ({
        ...list,
        todos: ensureSubTodos(list.todos)
      }))
    } else {
      lists.value = []
    }

    const lastId = localStorage.getItem('selectedListId')
    if (lastId && lists.value.some(l => l.id === lastId)) {
      selectedListId.value = lastId
    } else if (lists.value.length > 0 && lists.value[0]) {
      selectedListId.value = lists.value[0].id
    }

    if (selectedList.value) {
      updateTreeStatus(selectedList.value.todos)
    }

    const savedArchive = localStorage.getItem('archive_expanded')
    if (savedArchive !== null) {
      isArchiveExpanded.value = savedArchive === 'true'
    }

    const savedActive = localStorage.getItem('active_lists_expanded')
    if (savedActive !== null) {
      isActiveExpanded.value = savedActive === 'true'
    }
  }

  // --- ACTIONS ---
  const selectList = (id: string) => {
    selectedListId.value = id
    saveToLocalStorage()
  }

  const startEdit = (id: string, initialText: string) => {
    editingId.value = id
    editBuffer.value = initialText
  }

  const cancelEdit = () => {
    editingId.value = null
    editBuffer.value = ''
  }

  const applyEdit = (callback: (newText: string) => void) => {
    const trimmed = editBuffer.value.trim()
    if (trimmed) {
      callback(trimmed)
      saveToLocalStorage()
    }
    cancelEdit()
  }

  // --- DRAG & DROP ACTIONS ---
  const setDragging = (value: boolean) => {
    isDragging.value = value
    // Wenn das Dragging endet, alle Zonen sofort schließen
    if (!value) {
      if (dropTimer) clearTimeout(dropTimer)
      activeDropZoneId.value = null
    }
  }

  /**
   * Fordert die Aktivierung einer Dropzone an (mit Verzögerung).
   * Verhindert unruhiges Layout beim schnellen Überfahren.
   */
  const requestDropZone = (id: string | null) => {
    if (!isDragging.value) return;

    // Keinen Timer verwenden, sofort setzen für Echtzeit-Feedback
    activeDropZoneId.value = id;
  }

  const handleListDrag = (event: any) => {
    if (event.added) {
      const list = event.added.element as TodoList
      list.isActive = !inactiveLists.value.some(l => l.id === list.id)
      if (list.id === selectedListId.value) {
        if (list.isActive) isActiveExpanded.value = true;
        else isArchiveExpanded.value = true;
      }
      saveToLocalStorage()
    }
  }

  const finishListEdit = (list: TodoList) => {
    const text = editBuffer.value.trim()
    if (!text) {

      if (list.title === '') lists.value = lists.value.filter(l => l.id !== list.id)
      cancelEdit()
    } else {

      list.title = text;
      selectedListId.value = list.id
      applyEdit(() => {})
    }
  }

  const isSelectedInActive = computed(() => activeLists.value?.some(l => l.id === selectedListId.value))
  const isSelectedInArchive = computed(() => inactiveLists.value?.some(l => l.id === selectedListId.value))


  const toggleActiveLists = () => {
    if (isActiveExpanded.value && isSelectedInActive.value) return;
    isActiveExpanded.value = !isActiveExpanded.value;
    if (!isActiveExpanded.value && !isArchiveExpanded.value) isArchiveExpanded.value = true;
    saveToLocalStorage();
  };

  const toggleArchive = () => {
    if (isArchiveExpanded.value && isSelectedInArchive.value) return;
    isArchiveExpanded.value = !isArchiveExpanded.value;
    if (!isArchiveExpanded.value && !isActiveExpanded.value) isActiveExpanded.value = true;
    saveToLocalStorage()
  };

  const handleCreateList = () => {
    if (!isActiveExpanded.value) toggleActiveLists()
    const tempId = Date.now().toString()
    lists.value.push({ id: tempId, title: '', isActive: true, todos: [] })
    startEdit(tempId, '')
  }

  const getListProgress = (list: TodoList) => {
    const done = list.todos.filter(t => t.isDone).length;
    const total = list.todos.length;
    return `(${done}/${total})`;
  };

  const openListContextMenu = (e: MouseEvent, list: TodoList) => {
    openContextMenu(e, [
      { label: 'Umbenennen', action: () => startEdit(list.id, list.title) },
      {
        label: list.isActive ? 'Archivieren' : 'Reaktivieren',
        action: () => { list.isActive = !list.isActive; saveToLocalStorage(); }
      },
      { label: 'Löschen', variant: 'danger', action: () => deleteListWithUndo(list) }
    ], list);
  };

  const initSidebarState = () => {
    if (isSelectedInActive.value) isActiveExpanded.value = true
    else if (isSelectedInArchive.value) isArchiveExpanded.value = true
    if (!isActiveExpanded.value && !isArchiveExpanded.value) isActiveExpanded.value = true
  }

  // --- LÖSCH-LOGIK ---
  const deleteListWithUndo = (list: TodoList) => {
    // das Entfernen aus dem Array
    const result = findAndRemove(list)

    if (result) {
      // UI-Service benachrichtigen
      triggerToast({
        type: 'list',
        data: result.data,
        index: result.index
      })

      // speichern für persistenz
      saveToLocalStorage()
    }
  }

  const deleteListImmediately = (item: TodoList) => {
    findAndRemove(item);
    saveToLocalStorage();
  };

  const undoDeleteList = (action: UndoAction) => {
    // 1. Zurück ins globale Array
    lists.value.splice(action.index, 0, action.data);

    // 2. Die Liste wieder als "aktiv" markieren
    // selectList(action.data.id);

    // 3. Sicherstellen, dass die Sidebar den Bereich (Aktiv/Archiv) aufklappt
    if (action.data.isActive) {
      isActiveExpanded.value = true;
    } else {
      isArchiveExpanded.value = true;
    }

    saveToLocalStorage();
  };

  return {
    // State
    lists,
    selectedListId,
    editingId,
    editBuffer,
    isArchiveExpanded,
    isActiveExpanded,
    isDragging,
    activeDropZoneId,

    // Computed
    activeLists,
    inactiveLists,
    selectedList,
    isSelectedInActive,
    isSelectedInArchive,

    // Methoden
    saveToLocalStorage,
    loadFromLocalStorage,
    selectList,
    startEdit,
    cancelEdit,
    applyEdit,
    deleteListWithUndo,
    deleteListImmediately,
    undoDeleteList,
    setDragging,
    handleListDrag,
    finishListEdit,
    toggleActiveLists,
    toggleArchive,
    openListContextMenu,
    handleCreateList,
    getListProgress,
    initSidebarState,
    requestDropZone,
  }
}

// HELPER (nur lokal)
function findAndRemove(item: TodoList) {
  const targetArray = lists.value;

  // Wenn die aktuell ausgewählte Liste gelöscht wird, ID zurücksetzen
  if (selectedListId.value === item.id) {
    selectedListId.value = null;
  }

  const index = targetArray.findIndex(i => i.id === item.id);

  if (index !== -1) {
    // Daten für das potenzielle Undo sichern
    const deletedData = JSON.parse(JSON.stringify(targetArray[index]));

    // Das eigentliche Löschen
    targetArray.splice(index, 1);

    // Rückgabe für den Undo-Toast (hier ist parentId immer null/undefined für Listen)
    return { index, data: deletedData };
  }

  return null;
}
