<script setup>
const props = defineProps({
  height: {
    type: String,
    default: '1rem'
  },
  width: {
    type: String,
    default: '100%'
  },
  rounded: {
    type: Boolean,
    default: true
  }
});
</script>

<template>
  <div
    class="skeleton"
    :style="{ height: props.height, width: props.width, borderRadius: props.rounded ? 'var(--radius-sm)' : '0' }"
  />
</template>

<style scoped>
.skeleton {
  background: linear-gradient(90deg, rgba(148, 163, 184, 0.18) 25%, rgba(148, 163, 184, 0.4) 50%, rgba(148, 163, 184, 0.18) 75%);
  background-size: 200% 100%;
  animation: pulse 1.4s ease-in-out infinite;
}

@keyframes pulse {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}
</style>
