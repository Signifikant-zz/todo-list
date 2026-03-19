export interface TodoItem {
  id: string
  text: string
  isDone: boolean
  isIndeterminate?: boolean
  dueDate?: string
  calendarTitle?: string
  subTodos: TodoItem[]
}

export interface TodoList {
  id: string
  title: string
  isActive: boolean
  todos: TodoItem[]
}

export interface UndoAction {
  type: 'list' | 'todo';
  data: any;            // Das gelöschte Objekt (TodoList oder TodoItem)
  index: number;        // Wo saß es im Array?
  parentId?: string;    // Wichtig für Sub-Todos: Wo gehören sie hin?
}
