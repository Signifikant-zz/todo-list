import { ref, computed } from 'vue'

export interface TodoItem {
  id: string
  text: string
  isDone: boolean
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

// Globaler State
const lists = ref<TodoList[]>([])
const selectedListId = ref<string | null>(null)

// Initialisierung der Expands direkt aus dem LocalStorage
const isArchiveExpanded = ref(localStorage.getItem('archive_expanded') !== 'false');
const isActiveExpanded = ref(localStorage.getItem('active_lists_expanded') !== 'false');

export const contextMenu = ref({
  show: false,
  x: 0,
  y: 0,
  options: [] as ContextMenuOption[]
})

const editingId = ref<string | null>(null)
const editBuffer = ref('')

export function useTodoStore() {

  // --- COMPUTED PROPERTIES ---

  // Getter & Setter für Aktive Listen
  const activeLists = computed({
    get: () => lists.value.filter(l => l.isActive),
    set: (newList) => {
      newList.forEach(l => l.isActive = true);
      const inactive = lists.value.filter(l => !l.isActive);
      lists.value = [...newList, ...inactive];
      saveToLocalStorage();
    }
  })

  // Getter & Setter für Inaktive Listen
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

  // --- FUNKTIONEN ---

  const saveToLocalStorage = () => {
    localStorage.setItem('todo-app-lists', JSON.stringify(lists.value))
    if (selectedListId.value) {
      localStorage.setItem('selectedListId', selectedListId.value)
    }
    // Zustände der Sidebar-Sektionen speichern
    localStorage.setItem('archive_expanded', isArchiveExpanded.value.toString());
    localStorage.setItem('active_lists_expanded', isActiveExpanded.value.toString());
  }

  const loadFromLocalStorage = () => {
    const savedLists = localStorage.getItem('todo-app-lists')
    const lastId = localStorage.getItem('selectedListId')
    const savedArchiveExpanded = localStorage.getItem('archive_expanded')
    const savedActiveExpanded = localStorage.getItem('active_lists_expanded')

    if (savedLists) {
      lists.value = JSON.parse(savedLists)
    } else {
      lists.value = []
    }

    if (lastId && lists.value.some(l => l.id === lastId)) {
      selectedListId.value = lastId
    } else if (lists.value.length > 0 && lists.value[0]) {
      selectedListId.value = lists.value[0].id
    }

    // Zustände wiederherstellen (Standard ist true)
    isArchiveExpanded.value = savedArchiveExpanded !== 'false'
    isActiveExpanded.value = savedActiveExpanded !== 'false'
  }

  const addNewList = (title: string) => {
    const newList: TodoList = {
      id: Date.now().toString(),
      title: title,
      isActive: true,
      todos: []
    }
    lists.value.push(newList)
    selectedListId.value = newList.id
    saveToLocalStorage()
  }

  const selectList = (id: string) => {
    selectedListId.value = id
    saveToLocalStorage()
  }

  const openMenu = (e: MouseEvent, options: ContextMenuOption[]) => {
    e.preventDefault();
    contextMenu.value = {
      show: true,
      x: e.clientX,
      y: e.clientY,
      options
    };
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

  const toggleArchive = () => {
    isArchiveExpanded.value = !isArchiveExpanded.value;
    saveToLocalStorage();
  };

  const toggleActiveLists = () => {
    isActiveExpanded.value = !isActiveExpanded.value;
    saveToLocalStorage();
  };

  return {
    lists,
    activeLists,
    inactiveLists,
    selectedListId,
    selectedList,
    addNewList,
    selectList,
    saveToLocalStorage,
    loadFromLocalStorage,
    contextMenu,
    openMenu,
    editingId,
    editBuffer,
    startEdit,
    cancelEdit,
    applyEdit,
    isArchiveExpanded,
    toggleArchive,
    isActiveExpanded,
    toggleActiveLists
  }
}
