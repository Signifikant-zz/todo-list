import { ref }                from 'vue'

export interface ContextMenuOption {
  label: string;
  icon?: string;
  action: () => void;
  variant?: 'danger' | 'default';
  disabled?: boolean;
}

export interface ContextMenuState {
  show: boolean
  x: number
  y: number
  options: ContextMenuOption[]
  activeItem?: any
}

// GLOBAL
const contextMenu      = ref<ContextMenuState>({
  show: false,
  x: 0,
  y: 0,
  options: [] as ContextMenuOption[],
  activeItem: null as any
})


export function useContextMenu() {

  const openContextMenu = (e: MouseEvent, options: ContextMenuOption[], element: any = null) => {
    e.preventDefault()
    contextMenu.value = {
      show: true,
      x: e.clientX,
      y: e.clientY,
      options,
      activeItem: element
    }
  }

  const closeContextMenu = () => {
    contextMenu.value.show = false
    contextMenu.value.activeItem = null
  }


  return {
    contextMenu,
    openContextMenu,
    closeContextMenu
  }
}
