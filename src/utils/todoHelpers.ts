import type { TodoItem } from '@/types/todo'

export function updateTreeStatus(items: TodoItem[]) {
  items.forEach(item => {
    if (item.subTodos && item.subTodos.length > 0) {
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

export function ensureSubTodos(items: any[]): TodoItem[] {
  return items.map(item => ({
    ...item,
    subTodos: Array.isArray(item.subTodos) ? ensureSubTodos(item.subTodos) : []
  }))
}
