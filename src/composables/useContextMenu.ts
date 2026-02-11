import { ref }                from 'vue'

export interface ContextMenuOption {
  label: string;
  icon?: string;
  action: () => void;
  variant?: 'danger' | 'default';
}

export interface ContextMenuState {
  show: boolean
  x: number
  y: number
  options: ContextMenuOption[]
}

// GLOBAL
const contextMenu      = ref<ContextMenuState>({
  show: false,
  x: 0,
  y: 0,
  options: [] as ContextMenuOption[]
})


export function useContextMenu() {

  const openContextMenu = (e: MouseEvent, options: ContextMenuOption[]) => {
    e.preventDefault()
    contextMenu.value = {
      show: true,
      x: e.clientX,
      y: e.clientY,
      options
    }
  }

  const closeContextMenu = () => {
    contextMenu.value.show = false
  }


  return {
    contextMenu,
    openContextMenu,
    closeContextMenu
  }
}
