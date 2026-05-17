<script setup>
import { computed } from 'vue';
import { useRoute, useRouter, RouterLink, RouterView } from 'vue-router';
import { useStore } from 'vuex';
import ToastHost from './components/ToastHost.vue';
import BaseButton from './components/BaseButton.vue';

const store = useStore();
const route = useRoute();
const router = useRouter();

const isAuthenticated = computed(() => store.getters['auth/isAuthenticated']);
const user = computed(() => store.getters['auth/currentUser']);
const userGreeting = computed(() => user.value?.first_name || user.value?.email || 'there');

const navigation = computed(() => {
  const base = [
    { name: 'EventList', label: 'Browse Events', requiresAuth: false },
    { name: 'MyEvents', label: 'My Events', requiresAuth: true },
    { name: 'MyAttendances', label: 'My Attendance', requiresAuth: true },
    { name: 'Drafts', label: 'Draft Center', requiresAuth: true }
  ];
  return base.filter((item) => !item.requiresAuth || isAuthenticated.value);
});

function isActiveLink(name) {
  return route.name === name;
}

async function handleLogout() {
  await store.dispatch('auth/logout');
  router.push({ name: 'EventList' });
}
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <div class="app-container app-header__inner">
        <RouterLink to="/" class="brand">
          <span class="brand__logo">🎟️</span>
          <div>
            <strong>Eventitude</strong>
            <small>Plan. Attend. Engage.</small>
          </div>
        </RouterLink>
        <nav class="app-nav">
          <RouterLink
            v-for="link in navigation"
            :key="link.name"
            :to="{ name: link.name }"
            class="app-nav__item"
            :class="{ 'app-nav__item--active': isActiveLink(link.name) }"
          >
            {{ link.label }}
          </RouterLink>
        </nav>
        <div class="app-header__actions">
          <template v-if="isAuthenticated">
            <span class="app-header__greeting">Hi {{ userGreeting }}!</span>
            <BaseButton variant="ghost" size="sm" @click="router.push({ name: 'CreateEvent' })">
              Create Event
            </BaseButton>
            <BaseButton variant="secondary" size="sm" @click="handleLogout">
              Sign out
            </BaseButton>
          </template>
          <template v-else>
            <BaseButton variant="ghost" size="sm" @click="router.push({ name: 'Login' })">
              Sign in
            </BaseButton>
            <BaseButton variant="primary" size="sm" @click="router.push({ name: 'Register' })">
              Create account
            </BaseButton>
          </template>
        </div>
      </div>
    </header>
    <main>
      <div class="app-container">
        <RouterView />
      </div>
    </main>
    <ToastHost />
  </div>
</template>

<style scoped>
.app-header {
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
  position: sticky;
  top: 0;
  z-index: 20;
}

.app-header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  padding-block: 1.25rem;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: var(--color-text);
}

.brand__logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: rgba(17, 95, 246, 0.12);
  font-size: 1.25rem;
}

.brand strong {
  font-size: 1.25rem;
  display: block;
}

.brand small {
  color: var(--color-text-muted);
}

.app-nav {
  display: flex;
  gap: 1rem;
}

.app-nav__item {
  padding: 0.65rem 0.85rem;
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-weight: 600;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.app-nav__item:hover {
  background: rgba(17, 95, 246, 0.08);
  color: var(--color-primary);
  text-decoration: none;
}

.app-nav__item--active {
  background: rgba(17, 95, 246, 0.16);
  color: var(--color-primary);
}

.app-header__actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.app-header__greeting {
  color: var(--color-text-muted);
  font-size: 0.95rem;
}

@media (max-width: 960px) {
  .app-header__inner {
    flex-wrap: wrap;
  }

  .app-nav {
    order: 3;
    width: 100%;
    justify-content: center;
  }

  .app-header__actions {
    order: 2;
  }
}

@media (max-width: 640px) {
  .app-nav {
    flex-wrap: wrap;
    justify-content: flex-start;
  }

  .app-header__inner {
    gap: 1rem;
  }

  .app-header__actions {
    width: 100%;
    justify-content: flex-end;
    flex-wrap: wrap;
  }
}
</style>
