<script setup>
const props = defineProps({
  title: {
    type: String,
    default: 'Nothing to show yet.'
  },
  description: {
    type: String,
    default: ''
  }
});
</script>

<template>
  <div class="empty-state">
    <div class="empty-state__icon">☁️</div>
    <h3 class="empty-state__title">{{ props.title }}</h3>
    <p v-if="props.description" class="empty-state__description">{{ props.description }}</p>
    <slot />
  </div>
</template>

<style scoped>
.empty-state {
  padding: 3rem 1.5rem;
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-lg);
  text-align: center;
  background: var(--color-surface-alt);
  color: var(--color-text-muted);
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  align-items: center;
  justify-content: center;
}

.empty-state__icon {
  font-size: 2rem;
}

.empty-state__title {
  font-size: 1.15rem;
  color: var(--color-text);
}

.empty-state__description {
  max-width: 420px;
}
</style>
