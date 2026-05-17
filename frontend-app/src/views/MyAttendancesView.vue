<script setup>
import { computed, onMounted, reactive } from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';
import EventCard from '../components/EventCard.vue';
import BaseButton from '../components/BaseButton.vue';
import EmptyState from '../components/EmptyState.vue';

const store = useStore();
const router = useRouter();

const events = computed(() => store.getters['events/attendingEvents']);
const status = computed(() => store.getters['events/attendingStatus']);

const loadingMap = reactive({});

onMounted(async () => {
  await store.dispatch('events/fetchMyAttendances');
});

function openEvent(eventId) {
  router.push({ name: 'EventDetail', params: { id: eventId } });
}

async function cancelRegistration(eventId) {
  loadingMap[eventId] = true;
  try {
    await store.dispatch('events/unregister', eventId);
    await store.dispatch('events/fetchMyAttendances');
    await store.dispatch('events/fetchDetail', eventId);
  } catch {
    // toast handled
  } finally {
    loadingMap[eventId] = false;
  }
}
</script>

<template>
  <section class="section">
    <header class="section-header">
      <div>
        <h1 class="section-title">Events you are attending</h1>
        <p class="section-subtitle">
          Keep track of the sessions you have registered for and manage your participation.
        </p>
      </div>
      <BaseButton variant="secondary" @click="router.push({ name: 'EventList' })">
        Browse more events
      </BaseButton>
    </header>

    <div v-if="status.loading" class="grid grid--two">
      <div v-for="n in 4" :key="n" class="placeholder-card"></div>
    </div>

    <div v-else-if="!events.length">
      <EmptyState
        title="You have no upcoming attendance"
        description="Explore the latest events and secure your spot before seats fill up."
      >
        <BaseButton variant="primary" @click="router.push({ name: 'EventList' })">
          Discover events
        </BaseButton>
      </EmptyState>
    </div>

    <div v-else class="grid grid--two">
      <EventCard
        v-for="event in events"
        :key="event.event_id"
        :event="event"
        :is-owner="false"
        :is-registered="true"
        :action-in-flight="loadingMap[event.event_id]"
        @view="openEvent"
        @unregister="cancelRegistration"
      />
    </div>
  </section>
</template>

<style scoped>
.placeholder-card {
  height: 220px;
  border-radius: var(--radius-lg);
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
