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
const lists = ref<TodoList[]>([]) // Alle Listen (Daten-Quelle)
const selectedListId = ref<string | null>(null) // Aktuell gewählte Liste
const isArchiveExpanded = ref(localStorage.getItem('archive_expanded') !== 'false') // Sidebar Archiv offen?
const isActiveExpanded = ref(localStorage.getItem('active_lists_expanded') !== 'false') // Sidebar Aktiv offen?
const editingId = ref<string | null>(null) // ID des Elements im Edit-Modus
const editBuffer = ref('') // Temporärer Text beim Editieren

// --- UNDO / DELETE STATE ---
const showUndoToast = ref(false) // Steuert Sichtbarkeit der Undo-Bar
const undoAction = ref<{type: 'list' | 'todo', data: any, parentId?: string, index: number} | null>(null) // Backup-Daten
const deleteTimeout = ref<ReturnType<typeof setTimeout> | null>(null) // Handle für Lösch-Timer

// --- UI STATE ---
export const contextMenu = ref({
  show: false,
  x: 0,
  y: 0,
  options: [] as ContextMenuOption[]
})

export function useTodoStore() {

  // --- COMPUTED PROPERTIES (LOGIK) ---

  // Filtert aktive Listen für die Sidebar & erlaubt Drag-Reordering
  const activeLists = computed({
    get: () => lists.value.filter(l => l.isActive),
    set: (newList) => {
      newList.forEach(l => l.isActive = true);
      const inactive = lists.value.filter(l => !l.isActive);
      lists.value = [...newList, ...inactive];
      saveToLocalStorage();
    }
  })

  // Filtert archivierte Listen für die Sidebar & erlaubt Drag-Reordering
  const inactiveLists = computed({
    get: () => lists.value.filter(l => !l.isActive),
    set: (newList) => {
      newList.forEach(l => l.isActive = false);
      const active = lists.value.filter(l => l.isActive);
      lists.value = [...active, ...newList];
      saveToLocalStorage();
    }
  })

  // Gibt das vollständige Objekt der aktuell gewählten Liste zurück
  const selectedList = computed(() => {
    return lists.value.find(l => l.id === selectedListId.value) || null
  })

  // --- PERSISTENZ (LOCAL STORAGE) ---

  // Speichert den kompletten State im Browser
  const saveToLocalStorage = () => {
    localStorage.setItem('todo-app-lists', JSON.stringify(lists.value))
    if (selectedListId.value) localStorage.setItem('selectedListId', selectedListId.value)
    localStorage.setItem('archive_expanded', isArchiveExpanded.value.toString())
    localStorage.setItem('active_lists_expanded', isActiveExpanded.value.toString())
  }

  // Lädt Daten beim App-Start
  const loadFromLocalStorage = () => {
    const savedLists = localStorage.getItem('todo-app-lists')
    lists.value = savedLists ? JSON.parse(savedLists) : []

    const lastId = localStorage.getItem('selectedListId')
    if (lastId && lists.value.some(l => l.id === lastId)) {
      selectedListId.value = lastId
    } else if (lists.value.length > 0 && lists.value[0]) {
      selectedListId.value = lists.value[0].id
    }
  }

  // --- ACTIONS (LISTEN-MANAGEMENT) ---

  // Setzt die aktive Liste
  const selectList = (id: string) => {
    selectedListId.value = id
    saveToLocalStorage()
  }

  // Öffnet das Custom-Kontextmenü an Mausposition
  const openMenu = (e: MouseEvent, options: ContextMenuOption[]) => {
    e.preventDefault();
    contextMenu.value = { show: true, x: e.clientX, y: e.clientY, options };
  }

  // Startet Inline-Edit (Input-Feld statt Text)
  const startEdit = (id: string, initialText: string) => {
    editingId.value = id
    editBuffer.value = initialText
  }

  // Bricht Edit-Vorgang ab
  const cancelEdit = () => {
    editingId.value = null
    editBuffer.value = ''
  }

  // Speichert Edit-Vorgang
  const applyEdit = (callback: (newText: string) => void) => {
    const trimmed = editBuffer.value.trim()
    if (trimmed) {
      callback(trimmed)
      saveToLocalStorage()
    }
    cancelEdit()
  }

  // --- LÖSCH-LOGIK MIT UNDO ---

  // Entfernt Item und zeigt Undo-Toast für 6 Sekunden
  const deleteWithUndo = (type: 'list' | 'todo', item: any, parentId?: string) => {
    if (deleteTimeout.value) commitDeletion() // Sofort löschen falls Timer läuft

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

  // Stellt gelöschtes Item aus dem Backup wieder her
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

  // Bricht Timer ab (Toast weg, Daten noch im Backup)
  const cancelDeletion = () => {
    if (deleteTimeout.value) clearTimeout(deleteTimeout.value)
    deleteTimeout.value = null
    showUndoToast.value = false
  }

  // Schließt Vorgang ab (Backup leeren)
  const commitDeletion = () => {
    cancelDeletion()
    undoAction.value = null
  }

  // --- UNTERAUFGABEN HINZUFÜGEN ---
  const addSubTodo = (parentId: string, text: string) => {
    if (!selectedList.value) return;

    // Suche das Eltern-Element (rekursiv, falls wir später mehr Ebenen wollen)
    const findAndAdd = (items: TodoItem[]): boolean => {
      for (const item of items) {
        if (item.id === parentId) {
          if (!item.subTodos) item.subTodos = [];
          item.subTodos.push({
            id: Date.now().toString(),
            text: text,
            isDone: false,
            subTodos: []
          });
          return true;
        }
        if (item.subTodos && findAndAdd(item.subTodos)) return true;
      }
      return false;
    };

    findAndAdd(selectedList.value.todos);
    saveToLocalStorage();
  };

  // --- STORE RÜCKGABE ---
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
    commitDeletion
  }
}
