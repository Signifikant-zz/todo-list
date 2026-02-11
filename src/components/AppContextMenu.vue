<template>
  <div
      class="context-menu"
      :style="{ top: state.y + 'px', left: state.x + 'px' }"
      @mouseleave="handleMouseLeave"
  >
    <div
        v-for="(option, index) in state.options"
        :key="index"
        class="menu-item"
        :class="option.variant"
        @click="runAction(option.action)"
    >
      {{ option.label }}
    </div>
  </div>
</template>

<script setup lang="ts">

import {
  onMounted,
  onUnmounted
}                             from 'vue'
import { useContextMenu }     from '@/composables/useContextMenu'

const props = defineProps({
  // Variante A: Striktes Schließen bei Kante
  closeOnMouseLeave: { type: Boolean, default: false },
  // Variante B: Tolerantes Schließen bei Radius
  useRadiusCheck: { type: Boolean, default: false },
  radius: { type: Number, default: 40 }
})

const { contextMenu: state } = useContextMenu()

// Handler für Radius-Check
const checkDistance = (moveEvent: MouseEvent) => {
  const menuEl = document.querySelector('.context-menu')
  if (!menuEl) return

  const rect = menuEl.getBoundingClientRect()
  const dx = Math.max(rect.left - moveEvent.clientX, 0, moveEvent.clientX - rect.right)
  const dy = Math.max(rect.top - moveEvent.clientY, 0, moveEvent.clientY - rect.bottom)
  const distance = Math.sqrt(dx * dx + dy * dy)

  if (distance > props.radius) {
    state.value.show = false
  }
}

// Handler für einfaches MouseLeave
const handleMouseLeave = () => {
  if (props.closeOnMouseLeave) {
    state.value.show = false
  }
}

const closeMenu = () => {
  state.value.show = false;
};

onMounted(() => {
  // Radius-Wächter
  if (props.useRadiusCheck) {
    window.addEventListener('mousemove', checkDistance);
  }

  // Der klassische Klick-Wächter (überall außerhalb)
  // setTimeout verhindert, dass der Klick, der das Menü öffnet, es sofort schließt
  setTimeout(() => {
    window.addEventListener('click', closeMenu);
  }, 10);
});

onUnmounted(() => {
  window.removeEventListener('mousemove', checkDistance);
  window.removeEventListener('click', closeMenu);
});

const runAction = (action: Function) => {
  action()
  state.value.show = false
}

</script>

<style scoped>
.context-menu {
  position: fixed;
  z-index: 9999;
  background: white;
  border: 1px solid #e2e8f0;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
  border-radius: 8px;
  padding: 4px;
  min-width: 160px;
}
.menu-item {
  padding: 10px 12px;
  font-size: 14px;
  cursor: pointer;
  border-radius: 4px;
  transition: background 0.2s;
}
.menu-item:hover { background: #f1f5f9; }
.menu-item.danger { color: #ef4444; }
.menu-item.danger:hover { background: #fee2e2; }
</style>
