<script setup>
const props = defineProps({
  label: {
    type: String,
    default: ''
  },
  for: {
    type: String,
    default: ''
  },
  error: {
    type: String,
    default: ''
  },
  hint: {
    type: String,
    default: ''
  },
  required: {
    type: Boolean,
    default: false
  }
});
</script>

<template>
  <label class="form-field">
    <span v-if="label" class="form-field__label" :for="props.for">
      {{ label }}
      <span v-if="required" class="form-field__required">*</span>
    </span>
    <div class="form-field__control">
      <slot />
    </div>
    <p v-if="error" class="form-field__error">{{ error }}</p>
    <p v-else-if="hint" class="form-field__hint">{{ hint }}</p>
  </label>
</template>

<style scoped>
.form-field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  color: var(--color-text);
}

.form-field__label {
  font-weight: 600;
  font-size: 0.95rem;
}

.form-field__required {
  color: var(--color-danger);
  margin-left: 0.25rem;
}

.form-field__control ::v-deep(.base-input),
.form-field__control ::v-deep(.base-textarea),
.form-field__control ::v-deep(.base-select) {
  border-color: var(--color-border-strong);
}

.form-field__error {
  color: var(--color-danger);
  font-size: 0.85rem;
}

.form-field__hint {
  color: var(--color-text-muted);
  font-size: 0.85rem;
}
</style>
