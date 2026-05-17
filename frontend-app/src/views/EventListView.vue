<script setup>
import { reactive, computed, onMounted, watch } from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';
import BaseButton from '../components/BaseButton.vue';
import BaseInput from '../components/BaseInput.vue';
import BaseSelect from '../components/BaseSelect.vue';
import FormField from '../components/FormField.vue';
import EventCard from '../components/EventCard.vue';
import SkeletonBlock from '../components/SkeletonBlock.vue';
import EmptyState from '../components/EmptyState.vue';

const store = useStore();
const router = useRouter();

const filters = reactive({
  q: '',
  status: 'OPEN',
  from: '',
  to: ''
});

const statusOptions = [
  { value: 'OPEN', label: 'Open events' },
  { value: 'ARCHIVE', label: 'Archived' },
  { value: 'ALL', label: 'All events' }
];

const pagination = reactive({
  limit: 12
});

const actionLoading = reactive({});

const events = computed(() => store.getters['events/events']);
const listStatus = computed(() => store.getters['events/listStatus']);
const paginationState = computed(() => store.state.events.pagination);
const isAuthenticated = computed(() => store.getters['auth/isAuthenticated']);
const currentUserId = computed(() => store.getters['auth/currentUser']?.user_id);
const attendingEvents = computed(() => store.getters['events/attendingEvents']);

const attendingSet = computed(() => new Set(attendingEvents.value.map((event) => event.event_id)));

const listEmpty = computed(() => !listStatus.value.loading && events.value.length === 0);

function buildRequestParams({ append = false } = {}) {
  const params = {
    limit: pagination.limit,
    offset: append ? events.value.length : 0,
    append
  };
  if (filters.q) params.q = filters.q;
  if (filters.from) params.from = filters.from;
  if (filters.to) params.to = filters.to;
  if (filters.status && filters.status !== 'ALL') params.status = filters.status;
  return params;
}

async function loadEvents(options = {}) {
  await store.dispatch('events/fetchAll', buildRequestParams(options));
}

async function submitFilters() {
  await loadEvents({ append: false });
}

async function loadMore() {
  await loadEvents({ append: true });
}

async function ensureAttendanceData() {
  if (!isAuthenticated.value) return;
  await store.dispatch('events/fetchMyAttendances');
}

watch(
  () => isAuthenticated.value,
  async (authed) => {
    if (authed) {
      await ensureAttendanceData();
    }
  },
  { immediate: true }
);

onMounted(async () => {
  await loadEvents();
});

function canInteract(event) {
  const result = {
    isOwner: Number(event.creator_id) === Number(currentUserId.value),
    isRegistered: attendingSet.value.has(event.event_id),
    isArchived: event.close_registration === -1,
    isClosed: event.close_registration !== -1 && Date.now() > event.close_registration,
    isFull:
      event.max_attendees !== -1 &&
      event.number_attending !== undefined &&
      event.number_attending >= event.max_attendees
  };
  return result;
}

async function handleRegister(eventId) {
  if (!isAuthenticated.value) {
    router.push({ name: 'Login', query: { redirect: router.currentRoute.value.fullPath } });
    return;
  }
  actionLoading[eventId] = true;
  try {
    const detail = await store.dispatch('events/fetchDetail', eventId);
    const reasons = evaluateRegistration(detail);
    if (reasons) {
      store.dispatch(
        'ui/showToast',
        { message: reasons, intent: 'danger' },
        { root: true }
      );
      return;
    }
    await store.dispatch('events/register', eventId);
    await ensureAttendanceData();
    await store.dispatch('events/fetchDetail', eventId);
    await loadEvents();
  } catch (error) {
    if (error?.message) {
      store.dispatch(
        'ui/showToast',
        { message: error.message, intent: 'danger' },
        { root: true }
      );
    }
  } finally {
    actionLoading[eventId] = false;
  }
}

async function handleUnregister(eventId) {
  actionLoading[eventId] = true;
  try {
    await store.dispatch('events/unregister', eventId);
    await ensureAttendanceData();
    await store.dispatch('events/fetchDetail', eventId);
    await loadEvents();
  } catch (error) {
    if (error?.message) {
      store.dispatch(
        'ui/showToast',
        { message: error.message, intent: 'danger' },
        { root: true }
      );
    }
  } finally {
    actionLoading[eventId] = false;
  }
}

function evaluateRegistration(detail) {
  const userId = currentUserId.value;
  if (!detail) return 'Unable to fetch event details.';
  if (Number(detail.creator?.creator_id ?? detail.creator_id) === Number(userId)) {
    return 'You are already registered for your own event.';
  }
  if (detail.close_registration === -1) {
    return 'Event has been archived.';
  }
  if (detail.close_registration && Date.now() > detail.close_registration) {
    return 'Registration is closed.';
  }
  if (
    detail.max_attendees !== -1 &&
    typeof detail.number_attending === 'number' &&
    detail.number_attending >= detail.max_attendees
  ) {
    return 'Event is at full capacity.';
  }
  if (attendingSet.value.has(detail.event_id)) {
    return 'You are already registered.';
  }
  return null;
}

function goToDetail(eventId) {
  router.push({ name: 'EventDetail', params: { id: eventId } });
}

function goToEdit(eventId) {
  router.push({ name: 'EditEvent', params: { id: eventId } });
}
</script>

<template>
  <section class="section">
    <header class="section-header">
      <div>
        <h1 class="section-title">Discover events</h1>
        <p class="section-subtitle">
          Search for upcoming experiences and join the conversations that matter to you.
        </p>
      </div>
      <BaseButton
        v-if="isAuthenticated"
        variant="primary"
        size="sm"
        @click="router.push({ name: 'CreateEvent' })"
      >
        Create event
      </BaseButton>
    </header>

    <form class="filter-grid" @submit.prevent="submitFilters">
      <FormField label="Search" hint="Find by title, description, or location">
        <BaseInput v-model="filters.q" placeholder="Search events..." />
      </FormField>
      <FormField label="Status">
        <BaseSelect v-model="filters.status">
          <option
            v-for="option in statusOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </BaseSelect>
      </FormField>
      <FormField label="Start after (Year/Month/Day)">
        <BaseInput v-model="filters.from" type="date" placeholder="YYYY-MM-DD" />
      </FormField>
      <FormField label="Start before (Year/Month/Day)">
        <BaseInput v-model="filters.to" type="date" placeholder="YYYY-MM-DD" />
      </FormField>
      <div class="filter-grid__actions">
        <BaseButton type="submit" variant="primary">Apply filters</BaseButton>
        <BaseButton
          type="button"
          variant="ghost"
          @click="
            Object.assign(filters, { q: '', status: 'OPEN', from: '', to: '' });
            submitFilters();
          "
        >
          Reset
        </BaseButton>
      </div>
    </form>

    <div v-if="listStatus.loading" class="grid grid--two">
      <div v-for="n in 6" :key="n" class="skeleton-card">
        <SkeletonBlock height="24px" />
        <SkeletonBlock height="16px" width="80%" />
        <SkeletonBlock height="12px" width="60%" />
        <SkeletonBlock height="12px" width="90%" />
        <SkeletonBlock height="40px" />
      </div>
    </div>

    <div v-else-if="listEmpty">
      <EmptyState
        title="No events found"
        description="Try adjusting your filters or create a new event to get things started."
      >
        <BaseButton v-if="isAuthenticated" variant="primary" @click="router.push({ name: 'CreateEvent' })">
          Launch a new event
        </BaseButton>
      </EmptyState>
    </div>

    <div v-else class="grid grid--two">
      <EventCard
        v-for="event in events"
        :key="event.event_id"
        :event="event"
        :is-owner="canInteract(event).isOwner"
        :is-registered="canInteract(event).isRegistered"
        :can-register="isAuthenticated && !canInteract(event).isOwner && !canInteract(event).isArchived && !canInteract(event).isClosed"
        :action-in-flight="actionLoading[event.event_id]"
        @view="goToDetail"
        @edit="goToEdit"
        @register="handleRegister"
        @unregister="handleUnregister"
      />
    </div>

    <div v-if="paginationState.hasMore && !listStatus.loading" class="load-more">
      <BaseButton variant="secondary" @click="loadMore">
        Load more
      </BaseButton>
    </div>
  </section>
</template>

<style scoped>
.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
  background: var(--color-surface);
  padding: 1.5rem;
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-card);
}

.filter-grid__actions {
  display: flex;
  gap: 0.75rem;
  align-items: flex-end;
}

.skeleton-card {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.5rem;
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.load-more {
  margin-top: 2rem;
  display: flex;
  justify-content: center;
}

@media (max-width: 640px) {
  .filter-grid {
    grid-template-columns: 1fr;
  }

  .filter-grid__actions {
    justify-content: space-between;
  }
}
</style>
