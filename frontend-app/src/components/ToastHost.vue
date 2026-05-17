<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';

const store = useStore();

const toasts = computed(() => store.getters['ui/activeToasts']);

function dismiss(id) {
  store.dispatch('ui/dismissToast', id);
}
</script>

<template>
  <div class="toast-host" role="status" aria-live="polite">
    <div
      v-for="toast in toasts"
      :key="toast.id"
      class="toast"
      :class="`toast--${toast.intent}`"
    >
      <span>{{ toast.message }}</span>
      <button class="toast__close" type="button" @click="dismiss(toast.id)">×</button>
    </div>
  </div>
</template>

<style scoped>
.toast-host {
  position: fixed;
  right: 1.5rem;
  bottom: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  z-index: 1000;
}

.toast {
  min-width: 240px;
  max-width: 360px;
  padding: 0.85rem 1rem;
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.25);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  border-left: 4px solid var(--color-primary);
}

.toast--success {
  border-color: var(--color-success);
}

.toast--info {
  border-color: var(--color-primary);
}

.toast--danger {
  border-color: var(--color-danger);
}

.toast__close {
  background: transparent;
  border: none;
  color: inherit;
  cursor: pointer;
  font-size: 1.25rem;
  line-height: 1;
}

@media (max-width: 640px) {
  .toast-host {
    right: 0.75rem;
    left: 0.75rem;
    bottom: 0.75rem;
  }

  .toast {
    width: 100%;
  }
}
</style>
