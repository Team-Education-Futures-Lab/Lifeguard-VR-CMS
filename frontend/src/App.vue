<script setup>
import { ui, dismiss } from './lib/ui'
import ConfirmDialog from './components/ConfirmDialog.vue'
</script>

<template>
  <RouterView />

  <div class="toasts" aria-live="polite">
    <div v-for="t in ui.toasts" :key="t.id" class="toast">
      <span>{{ t.message }}</span>
      <button v-if="t.action" class="toast-action" @click="t.action(); dismiss(t.id)">{{ t.actionLabel }}</button>
    </div>
  </div>

  <ConfirmDialog v-if="ui.confirm" :question="ui.confirm" />
</template>

<style scoped>
.toasts {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: grid;
  gap: 8px;
  z-index: 80;
  max-width: calc(100% - 32px);
}
.toast {
  display: flex;
  align-items: center;
  gap: 16px;
  background: var(--fg);
  color: #fff;
  padding: 10px 16px;
  border-radius: var(--r);
  box-shadow: var(--shadow-lg);
  font-size: 0.9rem;
}
.toast-action { border: 0; background: transparent; color: color-mix(in srgb, var(--brand) 45%, white); font-weight: 600; cursor: pointer; }
</style>
