import { ref, computed } from 'vue'

// --- INTERFACES ---
export interface TodoItem {
  id: string
  text: string
  isDone: boolean
  subTodos: TodoItem[]
}

export interface TodoList {
  id: string
  title: string
  isActive: boolean
  todos: TodoItem[]
}

export interface ContextMenuOption {
  label: string;
  icon?: string;
  action: () => void;
  variant?: 'danger' | 'default';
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
export const contextMenu = ref({
  show: false,
  x: 0,
  y: 0,
  options: [] as ContextMenuOption[]
})

const isDragging = ref(false)
const activeDropZoneId = ref<string | null>(null)
let dropTimer: ReturnType<typeof setTimeout> | null = null

/**
 * DER STORE
 */
export function useTodoStore() {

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

  const openMenu = (e: MouseEvent, options: ContextMenuOption[]) => {
    e.preventDefault();
    contextMenu.value = { show: true, x: e.clientX, y: e.clientY, options };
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

  // --- LÖSCH-LOGIK & UNTERAUFGABEN ---

  const deleteWithUndo = (type: 'list' | 'todo', item: any, parentId?: string) => {
    if (deleteTimeout.value) commitDeletion()
    let targetArray = type === 'list' ? lists.value : lists.value.find(l => l.id === parentId)?.todos
    if (!targetArray) return

    const index = targetArray.findIndex((i: any) => i.id === item.id)
    if (index !== -1) {
      undoAction.value = { type, data: JSON.parse(JSON.stringify(item)), parentId, index }
      targetArray.splice(index, 1)
      if (type === 'list' && selectedListId.value === item.id) selectedListId.value = null
      showUndoToast.value = true
      deleteTimeout.value = setTimeout(commitDeletion, 6000)
      saveToLocalStorage()
    }
  }

  const undoDeletion = () => {
    if (!undoAction.value) return
    const { type, data, parentId, index } = undoAction.value
    let targetArray = type === 'list' ? lists.value : lists.value.find(l => l.id === parentId)?.todos
    if (targetArray) {
      targetArray.splice(index, 0, data)
      if (type === 'list') selectList(data.id)
      cancelDeletion()
      saveToLocalStorage()
    }
  }

  const cancelDeletion = () => {
    if (deleteTimeout.value) clearTimeout(deleteTimeout.value)
    deleteTimeout.value = null
    showUndoToast.value = false
  }

  const commitDeletion = () => {
    cancelDeletion()
    undoAction.value = null
  }

  const addSubTodo = (parentId: string, text: string) => {
    const findAndAdd = (items: TodoItem[]): boolean => {
      for (const item of items) {
        if (item.id === parentId) {
          item.subTodos.push({ id: Date.now().toString(), text, isDone: false, subTodos: [] })
          return true
        }
        if (item.subTodos.length > 0 && findAndAdd(item.subTodos)) return true
      }
      return false
    }
    if (selectedList.value) {
      findAndAdd(selectedList.value.todos)
      saveToLocalStorage()
    }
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
    contextMenu,
    isDragging,
    activeDropZoneId,

    // Computed
    activeLists,
    inactiveLists,
    selectedList,

    // Methoden
    saveToLocalStorage,
    loadFromLocalStorage,
    selectList,
    openMenu,
    startEdit,
    cancelEdit,
    applyEdit,
    deleteWithUndo,
    undoDeletion,
    commitDeletion,
    addSubTodo,
    setDragging,
    requestDropZone
  }
}
