<script setup>
import { computed } from 'vue';

const props = defineProps({
  type: {
    type: String,
    default: 'button'
  },
  variant: {
    type: String,
    default: 'primary'
  },
  size: {
    type: String,
    default: 'md'
  },
  block: {
    type: Boolean,
    default: false
  },
  disabled: {
    type: Boolean,
    default: false
  }
});

const variantClass = computed(() => `btn--${props.variant}`);
const sizeClass = computed(() => `btn--${props.size}`);
</script>

<template>
  <button
    :type="type"
    class="btn"
    :class="[variantClass, sizeClass, { 'btn--block': block }]"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>

<style scoped>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.65rem 1.25rem;
  font-weight: 600;
  border-radius: var(--radius-md);
  border: 1px solid transparent;
  cursor: pointer;
  transition: transform 0.1s ease, box-shadow 0.2s ease, background-color 0.2s ease;
  background: var(--color-surface);
  color: var(--color-text);
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  box-shadow: none;
  transform: none;
}

.btn:not(:disabled):active {
  transform: translateY(1px);
}

.btn--block {
  width: 100%;
}

.btn--sm {
  padding: 0.45rem 0.8rem;
  font-size: 0.85rem;
}

.btn--md {
  font-size: 1rem;
}

.btn--lg {
  padding: 0.85rem 1.75rem;
  font-size: 1.05rem;
}

.btn--primary {
  background: var(--color-primary);
  color: #fff;
  box-shadow: 0 6px 14px rgba(17, 95, 246, 0.25);
}

.btn--primary:hover:not(:disabled) {
  background: var(--color-primary-strong);
}

.btn--secondary {
  background: var(--color-surface-alt);
  color: var(--color-text);
  border-color: var(--color-border);
}

.btn--secondary:hover:not(:disabled) {
  background: var(--color-surface);
}

.btn--ghost {
  background: transparent;
  color: var(--color-text-muted);
}

.btn--ghost:hover:not(:disabled) {
  color: var(--color-text);
  background: rgba(255, 255, 255, 0.06);
}

.btn--danger {
  background: var(--color-danger);
  color: #fff;
}

.btn--danger:hover:not(:disabled) {
  background: var(--color-danger-strong);
}
</style>
