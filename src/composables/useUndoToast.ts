import {
  ref
}                             from 'vue'

// --- GLOBAL STATE  ---
const showUndoToast = ref(false)
const undoAction = ref<{type: 'list' | 'todo', data: any, parentId?: string, index: number} | null>(null)
const deleteTimeout = ref<ReturnType<typeof setTimeout> | null>(null)

/**
 * DER STORE
 */
export function useUndoToast() {

  const commitDeletion = () => {
    cancelDeletion()
    undoAction.value = null
  }

  const cancelDeletion = () => {
    if (deleteTimeout.value) clearTimeout(deleteTimeout.value)
    deleteTimeout.value = null
    showUndoToast.value = false
  }

  const triggerToast = (actionData: any) => {
    if (deleteTimeout.value) commitDeletion()

    undoAction.value = actionData
    showUndoToast.value = true

    deleteTimeout.value = setTimeout(() => {
      showUndoToast.value = false
      undoAction.value = null
    }, 6000)
  }


  return {
    // State
    deleteTimeout,
    showUndoToast,
    undoAction,

    // Computed

    // Methoden
    cancelDeletion,
    commitDeletion,
    triggerToast

  }
}

// HELPER (nur lokal)
