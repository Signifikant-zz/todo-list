<template>
  <div
      ref="menuRef"
      class="context-menu"
      :style="menuStyle"
      @mouseleave="handleMouseLeave"
      @contextmenu.prevent
  >
    <div
        v-for="(option, index) in state.options"
        :key="index"
        class="menu-item"
        :class="[option.variant, { 'is-disabled': option.disabled }]"
        :disabled="option.disabled"
        @click="!option.disabled && runAction(option.action)"
    >
      {{ option.label }}
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ref,
  computed,
  onMounted,
  onUnmounted,
  useTemplateRef,
  type CSSProperties
}                             from 'vue'
import { useContextMenu }     from '@/composables/useContextMenu'

const props                   = defineProps({

  closeOnMouseLeave: { type: Boolean, default: false },
  useRadiusCheck: { type: Boolean, default: false },
  radius: { type: Number, default: 40 }
})

const {
  contextMenu: state,
  closeContextMenu
}                             = useContextMenu()
const menuRef                 = useTemplateRef<HTMLElement>('menuRef')
const adjustedPos             = ref({ x: state.value.x, y: state.value.y })
const isPositioned            = ref(false)

const menuStyle = computed(() => ({
  top: adjustedPos.value.y + 'px',
  left: adjustedPos.value.x + 'px',
  visibility: isPositioned.value ? 'visible' : 'hidden' as CSSProperties['visibility']
}))

const calculatePosition = () => {
  if (!menuRef.value) return
  const { x, y } = state.value
  const menuWidth = menuRef.value.offsetWidth
  const menuHeight = menuRef.value.offsetHeight
  const padding = 10

  let finalX = x
  let finalY = y

  if (x + menuWidth > window.innerWidth - padding) finalX = x - menuWidth
  if (y + menuHeight > window.innerHeight - padding) finalY = y - menuHeight

  finalX = Math.max(padding, finalX)
  finalY = Math.max(padding, finalY)

  adjustedPos.value = { x: finalX, y: finalY }
  isPositioned.value = true
}

const closeMenu = () => {
  closeContextMenu()
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    closeMenu()
  }
}

const checkDistance = (moveEvent: MouseEvent) => {
  if (!menuRef.value) return
  const rect = menuRef.value.getBoundingClientRect()
  const dx = Math.max(rect.left - moveEvent.clientX, 0, moveEvent.clientX - rect.right)
  const dy = Math.max(rect.top - moveEvent.clientY, 0, moveEvent.clientY - rect.bottom)
  if (Math.sqrt(dx * dx + dy * dy) > props.radius) closeMenu()
}
const handleMouseLeave = () => { if (props.closeOnMouseLeave) closeMenu() }

onMounted(() => {
  calculatePosition()
  window.addEventListener('keydown', handleKeyDown)
  if (props.useRadiusCheck) window.addEventListener('mousemove', checkDistance)
  setTimeout(() => window.addEventListener('click', closeMenu), 10)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('mousemove', checkDistance)
  window.removeEventListener('click', closeMenu)
})

const runAction = (action: Function) => {
  action()
  closeMenu();
}
</script>

<style scoped>
:focus:not(:focus-visible) {
  outline: none !important;
  box-shadow: none !important;
}

.context-menu {
  position: fixed;
  z-index: 9999;
  background: white;
  border: 1px solid #e2e8f0;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
  border-radius: 8px;
  padding: 4px;
  min-width: 160px;
  user-select: none;

  /* Aggressiver Reset gegen jegliche Fokus-Rahmen */
  pointer-events: auto;
  outline: none !important;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1) !important;
}

/* Verhindert, dass der Browser beim Fokus eine Border zieht */
.context-menu:focus,
.context-menu:active,
.context-menu:focus-visible {
  outline: none !important;
}

.menu-item {
  padding: 10px 12px;
  font-size: 14px;
  cursor: pointer;
  border-radius: 4px;
  transition: background 0.1s;
  outline: none !important;
}

.menu-item:hover {
  background: #f1f5f9;
}

.menu-item.danger { color: #ef4444; }
.menu-item.danger:hover { background: #fee2e2; }

div.is-disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background: transparent !important;
  color: var(--text-muted);
}

</style>
