<script setup>
import { onMounted, computed } from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';
import EventCard from '../components/EventCard.vue';
import BaseButton from '../components/BaseButton.vue';
import EmptyState from '../components/EmptyState.vue';

const store = useStore();
const router = useRouter();

const events = computed(() => store.getters['events/myEvents']);
const status = computed(() => store.getters['events/myStatus']);

onMounted(async () => {
  await store.dispatch('events/fetchMyEvents');
});

function openEvent(eventId) {
  router.push({ name: 'EventDetail', params: { id: eventId } });
}

function editEvent(eventId) {
  router.push({ name: 'EditEvent', params: { id: eventId } });
}
</script>

<template>
  <section class="section">
    <header class="section-header">
      <div>
        <h1 class="section-title">Your hosted events</h1>
        <p class="section-subtitle">
          Monitor upcoming sessions, manage attendees, and keep details up to date.
        </p>
      </div>
      <BaseButton variant="primary" @click="router.push({ name: 'CreateEvent' })">
        Create event
      </BaseButton>
    </header>

    <div v-if="status.loading" class="grid grid--two">
      <div v-for="n in 4" :key="n" class="placeholder-card"></div>
    </div>

    <div v-else-if="!events.length">
      <EmptyState
        title="You haven't hosted anything yet"
        description="Lead the conversation by creating an event tailored to your community."
      >
        <BaseButton variant="primary" @click="router.push({ name: 'CreateEvent' })">
          Plan your first event
        </BaseButton>
      </EmptyState>
    </div>

    <div v-else class="grid grid--two">
      <EventCard
        v-for="event in events"
        :key="event.event_id"
        :event="event"
        :is-owner="true"
        @view="openEvent"
        @edit="editEvent"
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
