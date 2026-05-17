<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';
import dayjs from 'dayjs';
import BaseButton from '../components/BaseButton.vue';
import EmptyState from '../components/EmptyState.vue';

const store = useStore();
const router = useRouter();

const drafts = computed(() => store.getters['drafts/allDrafts']);
const eventDrafts = computed(() => store.getters['drafts/eventDrafts']);
const questionDrafts = computed(() => store.getters['drafts/questionDrafts']);

function resumeDraft(draft) {
  if (draft.type === 'event') {
    const routeName = draft.meta?.eventId ? 'EditEvent' : 'CreateEvent';
    const params = draft.meta?.eventId ? { id: draft.meta.eventId } : undefined;
    router.push({
      name: routeName,
      params,
      query: { draftId: draft.id }
    });
  } else if (draft.type === 'question') {
    router.push({
      name: 'EventDetail',
      params: { id: draft.meta?.eventId },
      query: { draftId: draft.id }
    });
  }
}

function deleteDraft(id) {
  store.dispatch('drafts/deleteDraft', id);
}

function clearAll() {
  store.dispatch('drafts/clear');
}

function formattedTime(timestamp) {
  return dayjs(timestamp).format('MMM D, YYYY HH:mm');
}
</script>

<template>
  <section class="section">
    <header class="section-header">
      <div>
        <h1 class="section-title">Draft center</h1>
        <p class="section-subtitle">
          Resume unfinished events and questions across your workflow. Drafts are stored locally on this device.
        </p>
      </div>
      <BaseButton
        v-if="drafts.length"
        variant="ghost"
        @click="clearAll"
      >
        Clear all drafts
      </BaseButton>
    </header>

    <div v-if="!drafts.length">
      <EmptyState
        title="No drafts stored"
        description="Drafts will appear here when you save progress while creating an event or preparing a question."
      >
        <BaseButton variant="primary" @click="router.push({ name: 'CreateEvent' })">
          Start a new event
        </BaseButton>
      </EmptyState>
    </div>

    <div v-else class="draft-grid">
      <section v-if="eventDrafts.length" class="draft-card">
        <header>
          <h2>Event drafts</h2>
          <p>{{ eventDrafts.length }} saved {{ eventDrafts.length === 1 ? 'draft' : 'drafts' }}</p>
        </header>
        <ul class="draft-list">
          <li v-for="draft in eventDrafts" :key="draft.id" class="draft-item">
            <div>
              <h3>{{ draft.data.name || 'Untitled event' }}</h3>
              <p>
                Last saved {{ formattedTime(draft.createdAt) }} ·
                {{ draft.meta?.eventId ? 'Edit existing event' : 'New event' }}
              </p>
            </div>
            <div class="draft-item__actions">
              <BaseButton size="sm" variant="secondary" @click="resumeDraft(draft)">
                Continue
              </BaseButton>
              <BaseButton size="sm" variant="ghost" @click="deleteDraft(draft.id)">
                Delete
              </BaseButton>
            </div>
          </li>
        </ul>
      </section>

      <section v-if="questionDrafts.length" class="draft-card">
        <header>
          <h2>Question drafts</h2>
          <p>{{ questionDrafts.length }} saved {{ questionDrafts.length === 1 ? 'draft' : 'drafts' }}</p>
        </header>
        <ul class="draft-list">
          <li v-for="draft in questionDrafts" :key="draft.id" class="draft-item">
            <div>
              <h3>{{ draft.data.content.slice(0, 60) }}{{ draft.data.content.length > 60 ? '…' : '' }}</h3>
              <p>
                Event #{{ draft.meta?.eventId }} · Last saved {{ formattedTime(draft.createdAt) }}
              </p>
            </div>
            <div class="draft-item__actions">
              <BaseButton size="sm" variant="secondary" @click="resumeDraft(draft)">
                Continue
              </BaseButton>
              <BaseButton size="sm" variant="ghost" @click="deleteDraft(draft.id)">
                Delete
              </BaseButton>
            </div>
          </li>
        </ul>
      </section>
    </div>
  </section>
</template>

<style scoped>
.draft-grid {
  display: grid;
  gap: 2rem;
}

.draft-card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-card);
  padding: 2rem;
}

.draft-card header h2 {
  margin: 0;
}

.draft-card header p {
  margin: 0.25rem 0 1.25rem;
  color: var(--color-text-muted);
}

.draft-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.draft-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  padding: 1rem 0;
  border-bottom: 1px solid var(--color-border);
}

.draft-item:last-child {
  border-bottom: none;
}

.draft-item h3 {
  margin: 0;
  font-size: 1.05rem;
}

.draft-item p {
  margin: 0.35rem 0 0;
  color: var(--color-text-muted);
}

.draft-item__actions {
  display: flex;
  gap: 0.5rem;
}

@media (max-width: 640px) {
  .draft-item {
    flex-direction: column;
    align-items: stretch;
  }

  .draft-item__actions {
    justify-content: flex-end;
  }
}
</style>
