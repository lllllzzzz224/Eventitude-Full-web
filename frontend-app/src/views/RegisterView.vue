<script setup>
import { reactive, computed } from 'vue';
import { useStore } from 'vuex';
import { useRouter, RouterLink } from 'vue-router';
import BaseButton from '../components/BaseButton.vue';
import BaseInput from '../components/BaseInput.vue';
import FormField from '../components/FormField.vue';

const store = useStore();
const router = useRouter();

const form = reactive({
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  confirmPassword: ''
});

const errors = reactive({
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  confirmPassword: ''
});

const status = computed(() => store.getters['auth/authStatus']);

function validate() {
  errors.first_name = form.first_name ? '' : 'First name is required.';
  errors.last_name = form.last_name ? '' : 'Last name is required.';
  errors.email = form.email ? '' : 'Email is required.';
  errors.password = form.password
    ? ''
    : 'Password is required.';
  if (form.password) {
    const valid = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,30}$/.test(form.password);
    errors.password = valid ? '' : 'Password must contain upper, lower, number and symbol (8-30 chars).';
  }
  errors.confirmPassword = form.password === form.confirmPassword ? '' : 'Passwords do not match.';
  return Object.values(errors).every((msg) => !msg);
}

async function handleSubmit() {
  if (!validate()) return;
  try {
    await store.dispatch('auth/register', {
      first_name: form.first_name,
      last_name: form.last_name,
      email: form.email,
      password: form.password
    });
    router.replace({ name: 'Login' });
  } catch {
    // store handles toast
  }
}
</script>

<template>
  <section class="auth-page">
    <div class="auth-card">
      <header class="auth-card__header">
        <h1>Join Eventitude</h1>
        <p>Create an account to host, discover, and join events.</p>
      </header>
      <form @submit.prevent="handleSubmit">
        <div class="auth-card__grid">
          <FormField label="First name" for="first_name" required :error="errors.first_name">
            <BaseInput
              id="first_name"
              v-model="form.first_name"
              placeholder="Jane"
              autocomplete="given-name"
            />
          </FormField>
          <FormField label="Last name" for="last_name" required :error="errors.last_name">
            <BaseInput
              id="last_name"
              v-model="form.last_name"
              placeholder="Doe"
              autocomplete="family-name"
            />
          </FormField>
        </div>
        <FormField label="Email" for="email" required :error="errors.email">
          <BaseInput
            id="email"
            v-model="form.email"
            type="email"
            placeholder="you@example.com"
            autocomplete="email"
          />
        </FormField>
        <FormField label="Password" for="password" required :error="errors.password" hint="Use 8-30 characters including upper/lowercase letters, a number, and a symbol.">
          <BaseInput
            id="password"
            v-model="form.password"
            type="password"
            autocomplete="new-password"
            placeholder="Create a strong password"
          />
        </FormField>
        <FormField label="Confirm password" for="confirmPassword" required :error="errors.confirmPassword">
          <BaseInput
            id="confirmPassword"
            v-model="form.confirmPassword"
            type="password"
            autocomplete="new-password"
            placeholder="Repeat your password"
          />
        </FormField>
        <BaseButton variant="primary" type="submit" :disabled="status.loading">
          <span v-if="status.loading">Creating account...</span>
          <span v-else>Sign up</span>
        </BaseButton>
      </form>
      <footer class="auth-card__footer">
        <span>Already have an account?</span>
        <RouterLink :to="{ name: 'Login' }">Sign in.</RouterLink>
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
  max-width: 520px;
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

.auth-card__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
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

  .auth-card__grid {
    grid-template-columns: 1fr;
  }
}
</style>
