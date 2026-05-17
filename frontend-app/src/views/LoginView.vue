<script setup>
import { reactive, computed } from 'vue';
import { useStore } from 'vuex';
import { useRouter, useRoute, RouterLink } from 'vue-router';
import BaseButton from '../components/BaseButton.vue';
import BaseInput from '../components/BaseInput.vue';
import FormField from '../components/FormField.vue';

const store = useStore();
const router = useRouter();
const route = useRoute();

const form = reactive({
  email: '',
  password: ''
});

const errors = reactive({
  email: '',
  password: ''
});

const status = computed(() => store.getters['auth/authStatus']);

function validate() {
  errors.email = form.email ? '' : 'Email is required.';
  errors.password = form.password ? '' : 'Password is required.';
  return !errors.email && !errors.password;
}

async function handleSubmit() {
  if (!validate()) return;
  try {
    await store.dispatch('auth/login', { ...form });
    const redirect = route.query.redirect;
    router.replace(redirect || { name: 'EventList' });
  } catch {
    // toast already handled in store
  }
}
</script>

<template>
  <section class="auth-page">
    <div class="auth-card">
      <header class="auth-card__header">
        <h1>Welcome back</h1>
        <p>Sign in to manage your events and engage with attendees.</p>
      </header>
      <form @submit.prevent="handleSubmit">
        <FormField label="Email" for="email" required :error="errors.email">
          <BaseInput
            id="email"
            v-model="form.email"
            type="email"
            placeholder="you@example.com"
            autocomplete="email"
          />
        </FormField>
        <FormField label="Password" for="password" required :error="errors.password">
          <BaseInput
            id="password"
            v-model="form.password"
            type="password"
            placeholder="Enter your password"
            autocomplete="current-password"
          />
        </FormField>
        <BaseButton variant="primary" type="submit" :disabled="status.loading">
          <span v-if="status.loading">Signing in...</span>
          <span v-else>Sign in</span>
        </BaseButton>
      </form>
      <footer class="auth-card__footer">
        <span>Need an account?</span>
        <RouterLink :to="{ name: 'Register' }">Create one here.</RouterLink>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.auth-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 120px);
}

.auth-card {
  max-width: 420px;
  width: 100%;
  padding: 2.5rem;
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.auth-card__header h1 {
  margin: 0;
  font-size: 2rem;
}

.auth-card__header p {
  margin: 0.35rem 0 0;
  color: var(--color-text-muted);
}

.auth-card__footer {
  display: flex;
  gap: 0.5rem;
  font-size: 0.95rem;
  color: var(--color-text-muted);
}

@media (max-width: 640px) {
  .auth-card {
    padding: 2rem;
  }
}
</style>
