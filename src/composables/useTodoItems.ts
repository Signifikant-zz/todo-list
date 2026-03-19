import type { TodoItem }      from '@/types/todo'
import type { UndoAction }    from '@/types/todo'

import { useTodoLists }       from '@/composables/useTodoLists'
import { useUndoToast }       from '@/composables/useUndoToast'

import  { updateTreeStatus }  from '@/utils/todoHelpers'

/**
 * DER STORE
 */
export function useTodoItems() {

  const listService             = useTodoLists();

  // --- COMPUTED PROPERTIES ---


  // --- METHODS ---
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

    if (listService.selectedList.value) {
      findAndAdd(listService.selectedList.value.todos);
      // SOFORT den Baum aktualisieren - der Haken verschwindet
      updateTreeStatus(listService.selectedList.value.todos);
      // SOFORT in den Edit-Modus für das neue Element gehen
      listService.startEdit(newId, '');
      listService.saveToLocalStorage();
    }
  };

  const handleCheckboxChange = (item: TodoItem) => {
    // A. Kinder anpassen
    toggleChildrenRecursive(item, item.isDone);

    // B. Den gesamten Baum der aktuellen Liste validieren
    if (listService.selectedList.value) {
      updateTreeStatus(listService.selectedList.value.todos);
    }

    listService.saveToLocalStorage();
  }

  const deleteItemImmediately = (item: TodoItem) => {
    // Einfach löschen ohne Toast
    findAndRemove(item);
    listService.saveToLocalStorage();
  };

  const deleteItemWithUndo = (item: TodoItem) => {
    const undoService = useUndoToast();

    // Wir rufen den Helfer ganz unten in der Datei auf
    const result = findAndRemove(item);

    if (result) {
      // Toast auslösen
      undoService.triggerToast({
        type: 'todo',
        data: result.data,
        index: result.index,
        parentId: result.parentId
      });

      // Speichern über den Listen-Service
      listService.saveToLocalStorage();
    }
  };

  const undoDeleteItem = (action: UndoAction) => {
    // 1. Wir brauchen die aktuelle Liste, um zu wissen, wo wir suchen müssen
    const currentList = listService.selectedList.value;
    if (!currentList || !action.parentId) return;

    let targetArray: TodoItem[] | null = null;

    // 2. Deine Original-Logik: Wo gehört das Todo hin?
    if (action.parentId === listService.selectedListId.value) {
      // Es gehört direkt in die Liste (oberste Ebene)
      targetArray = currentList.todos;
    } else {
      // Es gehört in ein anderes Todo (Sub-Todo)
      const parentTodo = findItemById(currentList.todos, action.parentId);
      if (parentTodo) {
        targetArray = parentTodo.subTodos;
      }
    }

    // 3. Wenn wir den Platz gefunden haben: Zurück damit!
    if (targetArray) {
      targetArray.splice(action.index, 0, action.data);

      // 4. Status neu berechnen (dein updateTreeStatus)
      updateTreeStatus(currentList.todos);

      // 5. Über den Listen-Service speichern
      listService.saveToLocalStorage();
    }
  };

  const handleTodoDrag = () => {
    if (listService.selectedList.value) {
      updateTreeStatus(listService.selectedList.value.todos);
      listService.saveToLocalStorage();
    }
  };

  return {
    // State

    // Computed

    // Methoden
    addSubTodo,
    handleCheckboxChange,
    deleteItemImmediately,
    deleteItemWithUndo,
    undoDeleteItem,
    handleTodoDrag
  }
}

// HELPER (nur lokal)
function findItemById (items: TodoItem[], id: string): TodoItem | null {
  for (const item of items) {
    if (item.id === id) return item;
    const found = findItemById(item.subTodos, id);
    if (found) return found;
  }
  return null;
}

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
}

function findParentTodo (items: TodoItem[], childId: string): TodoItem | null {
  for (const item of items) {
    if (item.subTodos.some(sub => sub.id === childId)) return item;
    const found = findParentTodo(item.subTodos, childId);
    if (found) return found;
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
// --> ausgelagert nach /utils/todoHelpers - weil auch in useTodoLists benötigt
// function updateTreeStatus (items: TodoItem[]) {
//   items.forEach(item => {
//     if (item.subTodos && item.subTodos.length > 0) {
//       // Erst die Tiefe berechnen
//       updateTreeStatus(item.subTodos);
//
//       const allChecked = item.subTodos.every(s => s.isDone);
//       const someCheckedOrIndeterminate = item.subTodos.some(s => s.isDone || s.isIndeterminate);
//
//       if (allChecked) {
//         item.isDone = true;
//         item.isIndeterminate = false;
//       } else if (someCheckedOrIndeterminate) {
//         item.isDone = false;
//         item.isIndeterminate = true;
//       } else {
//         item.isDone = false;
//         item.isIndeterminate = false;
//       }
//     }
//   })
// }

function findAndRemove(item: TodoItem) {
  const listService = useTodoLists();
  const currentList = listService.selectedList.value;
  if (!currentList) return null;

  let targetArray: TodoItem[] | null;
  let actualParentId: string | null;

  // 1. Suche: Oberste Ebene
  if (currentList.todos.some(t => t.id === item.id)) {
    targetArray = currentList.todos;
    actualParentId = listService.selectedListId.value;
  } else {
    // 2. Suche: Tiefe Ebenen (nutzt die Helper findParentArray/Todo)
    targetArray = findParentArray(currentList.todos, item.id);
    const parentTodo = findParentTodo(currentList.todos, item.id);
    actualParentId = parentTodo ? parentTodo.id : null;
  }

  if (targetArray) {
    const index = targetArray.findIndex(i => i.id === item.id);
    if (index !== -1) {
      const deletedData = JSON.parse(JSON.stringify(targetArray[index]));

      // Das eigentliche Löschen
      targetArray.splice(index, 1);

      // Baum-Status aktualisieren
      updateTreeStatus(currentList.todos);

      return {
        index,
        data: deletedData,
        parentId: actualParentId ?? undefined
      };
    }
  }
  return null;
}
