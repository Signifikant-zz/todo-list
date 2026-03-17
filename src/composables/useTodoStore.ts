import { ref, computed }      from 'vue'
import { useContextMenu }     from '@/composables/useContextMenu'

// --- INTERFACES ---
export interface TodoItem {
  id: string
  text: string
  isDone: boolean
  isIndeterminate?: boolean;
  dueDate?: string; // ISO-Format '2026-02-25'
  calendarTitle?: string;
  subTodos: TodoItem[]
}

export interface TodoList {
  id: string
  title: string
  isActive: boolean
  todos: TodoItem[]
}

// --- GLOBAL STATE (SINGLETON) ---
// Diese Variablen existieren nur einmal in der gesamten App.
const lists = ref<TodoList[]>([])
const selectedListId = ref<string | null>(null)
const isArchiveExpanded = ref(localStorage.getItem('archive_expanded') !== 'false')
const isActiveExpanded = ref(localStorage.getItem('active_lists_expanded') !== 'false')
const editingId = ref<string | null>(null)
const editBuffer = ref('')

// --- UNDO / DELETE STATE ---
const showUndoToast = ref(false)
const undoAction = ref<{type: 'list' | 'todo', data: any, parentId?: string, index: number} | null>(null)
const deleteTimeout = ref<ReturnType<typeof setTimeout> | null>(null)

// --- UI & DRAG STATE (GLOBAL) ---
const isDragging = ref(false)
const activeDropZoneId = ref<string | null>(null)
let dropTimer: ReturnType<typeof setTimeout> | null = null

/**
 * DER STORE
 */
export function useTodoStore() {

  const { openContextMenu }     = useContextMenu();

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

  const ensureSubTodos = (items: any[]): TodoItem[] => {
    return items.map(item => ({
      ...item,
      subTodos: Array.isArray(item.subTodos) ? ensureSubTodos(item.subTodos) : []
    }))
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

  const handleTodoDrag = () => {
    if (selectedList.value) {
      updateTreeStatus(selectedList.value.todos);
    }
    saveToLocalStorage();
  };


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
      { label: 'Löschen', variant: 'danger', action: () => deleteWithUndo('list', list) }
    ], list);
  };

  const initSidebarState = () => {
    if (isSelectedInActive.value) isActiveExpanded.value = true
    else if (isSelectedInArchive.value) isArchiveExpanded.value = true
    if (!isActiveExpanded.value && !isArchiveExpanded.value) isActiveExpanded.value = true
  }

  // --- LÖSCH-LOGIK & UNTERAUFGABEN ---

  const deleteWithUndo = (type: 'list' | 'todo', item: any) => {
    // Falls noch ein alter Löschvorgang läuft: Sofort bestätigen
    if (deleteTimeout.value) commitDeletion();

    // Wir rufen den Helfer auf (erledigt Suchen & Löschen)
    const result = findAndRemove(type, item);

    if (result) {
      // Beleg für Undo speichern
      undoAction.value = {
        type,
        ...result,
        parentId: result.parentId ?? undefined // null zu undefined für TS
      };
      showUndoToast.value = true;
      deleteTimeout.value = setTimeout(commitDeletion, 6000);
      saveToLocalStorage();
    }
  };

  const deleteImmediately = (type: 'list' | 'todo', item: any) => {
    // Einfach löschen ohne Toast
    findAndRemove(type, item);
    saveToLocalStorage();
  };

  const undoDeletion = () => {
    if (!undoAction.value) return;
    const { type, data, parentId, index } = undoAction.value;

    let targetArray: any[] | null = null;

    if (type === 'list') {
      targetArray = lists.value;
    } else if (selectedList.value && parentId) {
      // Falls ParentId die aktuelle Liste ist -> oberste Ebene
      if (parentId === selectedListId.value) {
        targetArray = selectedList.value.todos;
      } else {
        // Ansonsten suchen wir das Parent-TODO
        const parentTodo = findItemById(selectedList.value.todos, parentId);
        if (parentTodo) targetArray = parentTodo.subTodos;
      }
    }

    if (targetArray) {
      targetArray.splice(index, 0, data);

      // Status neu berechnen (Parent könnte jetzt wieder "Strich" werden)
      if (type === 'todo' && selectedList.value) {
        updateTreeStatus(selectedList.value.todos);
      }

      if (type === 'list') selectList(data.id);
      cancelDeletion();
      saveToLocalStorage();
    }
  };

  const cancelDeletion = () => {
    if (deleteTimeout.value) clearTimeout(deleteTimeout.value)
    deleteTimeout.value = null
    showUndoToast.value = false
  }

  const commitDeletion = () => {
    cancelDeletion()
    undoAction.value = null
  }

  const addSubTodo = (parentId: string) => {
    const newId = Date.now().toString();
    const newSubTodo: TodoItem = {
      id: newId,
      text: '', // Startet leer
      isDone: false,
      subTodos: []
    };

    const findAndAdd = (items: TodoItem[]): boolean => {
      for (const item of items) {
        if (item.id === parentId) {
          item.subTodos.push(newSubTodo);
          return true;
        }
        if (item.subTodos.length > 0 && findAndAdd(item.subTodos)) return true;
      }
      return false;
    };

    if (selectedList.value) {
      findAndAdd(selectedList.value.todos);
      // SOFORT den Baum aktualisieren - der Haken verschwindet
      updateTreeStatus(selectedList.value.todos);
      // SOFORT in den Edit-Modus für das neue Element gehen
      startEdit(newId, '');
      saveToLocalStorage();
    }
  };

  const handleCheckboxChange = (item: TodoItem) => {
    // A. Kinder anpassen
    toggleChildrenRecursive(item, item.isDone);

    // B. Den gesamten Baum der aktuellen Liste validieren
    if (selectedList.value) {
      updateTreeStatus(selectedList.value.todos);
    }

    saveToLocalStorage();
  }

  return {
    // State
    lists,
    selectedListId,
    editingId,
    editBuffer,
    isArchiveExpanded,
    isActiveExpanded,
    showUndoToast,
    undoAction,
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
    deleteWithUndo,
    deleteImmediately,
    undoDeletion,
    commitDeletion,
    addSubTodo,
    setDragging,
    handleTodoDrag,
    handleListDrag,
    finishListEdit,
    toggleActiveLists,
    toggleArchive,
    openListContextMenu,
    handleCreateList,
    getListProgress,
    initSidebarState,
    requestDropZone,
    handleCheckboxChange
  }
}

// HELPER (nur lokal)
function findParentArray (items: TodoItem[], targetId: string): TodoItem[] | null {
  for (const item of items) {
    // Ist das Ziel ein direktes Kind von diesem Item?
    if (item.subTodos.some(sub => sub.id === targetId)) {
      return item.subTodos;
    }
    // Wenn nicht, such tiefer in den Kindern
    const found = findParentArray(item.subTodos, targetId);
    if (found) return found;
  }
  return null;
};

function findItemById (items: TodoItem[], id: string): TodoItem | null {
  for (const item of items) {
    if (item.id === id) return item;
    const found = findItemById(item.subTodos, id);
    if (found) return found;
  }
  return null;
};

function findParentTodo (items: TodoItem[], childId: string): TodoItem | null {
  for (const item of items) {
    if (item.subTodos.some(sub => sub.id === childId)) return item;
    const found = findParentTodo(item.subTodos, childId);
    if (found) return found;
  }
  return null;
};

function findAndRemove(type: 'list' | 'todo', item: any) {
  let targetArray: any[] | null = null;
  let actualParentId: string | null = null;

  if (type === 'list') {
    targetArray = lists.value;
    // Wenn die aktuell ausgewählte Liste gelöscht wird, ID zurücksetzen
    if (selectedListId.value === item.id) {
      selectedListId.value = null;
    }
  } else {
    // Da wir draußen sind, müssen wir die aktuelle Liste manuell finden
    const currentList = lists.value.find(l => l.id === selectedListId.value);
    if (!currentList) return null;

    // 1. Suche: Oberste Ebene
    if (currentList.todos.some(t => t.id === item.id)) {
      targetArray = currentList.todos;
      actualParentId = selectedListId.value;
    } else {
      // 2. Suche: Tiefe Ebenen
      targetArray = findParentArray(currentList.todos, item.id);
      const parentTodo = findParentTodo(currentList.todos, item.id);
      actualParentId = parentTodo ? parentTodo.id : null;
    }
  }

  if (targetArray) {
    const index = targetArray.findIndex((i: any) => i.id === item.id);
    if (index !== -1) {
      // Daten für das potenzielle Undo sichern
      const deletedData = JSON.parse(JSON.stringify(targetArray[index]));

      // Das eigentliche Löschen
      targetArray.splice(index, 1);

      // Baum-Status aktualisieren (nur bei Todos nötig)
      if (type === 'todo') {
        const currentList = lists.value.find(l => l.id === selectedListId.value);
        if (currentList) updateTreeStatus(currentList.todos);
      }

      // Wir geben alles zurück, was deleteWithUndo für den Toast/Undo braucht
      return { index, data: deletedData, parentId: actualParentId ?? undefined};
    }
  }
  return null;
}

// 1. Nach unten: Alles abhaken oder lösen
function toggleChildrenRecursive (item: TodoItem, status: boolean) {
  item.isDone = status;
  item.isIndeterminate = false; // Ein explizit gesetzter Haken entfernt den Strich
  if (item.subTodos && item.subTodos.length > 0) {
    item.subTodos.forEach(child => toggleChildrenRecursive(child, status));
  }
}

// 2. Nach oben: Status berechnen (Bottom-Up)
function updateTreeStatus (items: TodoItem[]) {
  items.forEach(item => {
    if (item.subTodos && item.subTodos.length > 0) {
      // Erst die Tiefe berechnen
      updateTreeStatus(item.subTodos);

      const allChecked = item.subTodos.every(s => s.isDone);
      const someCheckedOrIndeterminate = item.subTodos.some(s => s.isDone || s.isIndeterminate);

      if (allChecked) {
        item.isDone = true;
        item.isIndeterminate = false;
      } else if (someCheckedOrIndeterminate) {
        item.isDone = false;
        item.isIndeterminate = true;
      } else {
        item.isDone = false;
        item.isIndeterminate = false;
      }
    }
  });
}
