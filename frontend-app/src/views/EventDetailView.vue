<script setup>
import { reactive, ref, computed, onMounted, watch } from 'vue';
import { useStore } from 'vuex';
import { useRoute, useRouter } from 'vue-router';
import dayjs from 'dayjs';
import BaseButton from '../components/BaseButton.vue';
import BaseInput from '../components/BaseInput.vue';
import BaseTextarea from '../components/BaseTextarea.vue';
import EmptyState from '../components/EmptyState.vue';

const store = useStore();
const route = useRoute();
const router = useRouter();

const questionForm = reactive({
  content: ''
});

const questionErrors = reactive({
  content: ''
});

const questionLoading = ref(false);
const draftId = ref(null);

const isAuthenticated = computed(() => store.getters['auth/isAuthenticated']);
const currentUser = computed(() => store.getters['auth/currentUser']);
const attendingEvents = computed(() => store.getters['events/attendingEvents']);
const attendingSet = computed(() => new Set(attendingEvents.value.map((event) => event.event_id)));

const eventId = computed(() => Number(route.params.id));
const eventDetail = computed(() => store.getters['events/getEventById'](eventId.value));

const isOwner = computed(() => {
  if (!eventDetail.value || !currentUser.value) return false;
  return Number(eventDetail.value.creator?.creator_id ?? eventDetail.value.creator_id) === Number(currentUser.value.user_id);
});

const isRegistered = computed(() => attendingSet.value.has(eventId.value));

const eventStatus = computed(() => ({
  isArchived: eventDetail.value?.close_registration === -1,
  isClosed:
    eventDetail.value?.close_registration !== -1 &&
    Date.now() > Number(eventDetail.value?.close_registration ?? 0)
}));

const canRegister = computed(() => {
  if (!eventDetail.value || !isAuthenticated.value) return false;
  if (isOwner.value || eventStatus.value.isArchived || eventStatus.value.isClosed) return false;
  return true;
});

const canAskQuestion = computed(() => isAuthenticated.value && isRegistered.value && !isOwner.value);

async function hydrateEvent() {
  await store.dispatch('events/fetchDetail', eventId.value);
}

async function ensureAttendanceData() {
  if (!isAuthenticated.value) return;
  await store.dispatch('events/fetchMyAttendances');
}

watch(
  () => route.params.id,
  async () => {
    await hydrateEvent();
  }
);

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
  await hydrateEvent();
  if (route.query.draftId) {
    loadDraft(String(route.query.draftId));
  }
});

function formatDate(value) {
  if (!value) return 'N/A';
  return dayjs(Number(value)).format('MMMM D, YYYY HH:mm');
}

function capacityCopy(detail) {
  if (!detail) return '';
  if (detail.max_attendees === -1) return 'Unlimited seats';
  return `${detail.number_attending ?? 0} / ${detail.max_attendees}`;
}

function evaluateRegistration(detail) {
  if (!detail) return 'Unable to load event.';
  if (!isAuthenticated.value) return 'Please sign in to register.';

  const userId = currentUser.value?.user_id;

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

async function handleRegister() {
  if (!isAuthenticated.value) {
    router.push({ name: 'Login', query: { redirect: route.fullPath } });
    return;
  }
  try {
    const detail = await store.dispatch('events/fetchDetail', eventId.value);
    const message = evaluateRegistration(detail);
    if (message) {
      store.dispatch(
        'ui/showToast',
        { message, intent: 'danger' },
        { root: true }
      );
      return;
    }
    await store.dispatch('events/register', eventId.value);
    await ensureAttendanceData();
    await store.dispatch('events/fetchDetail', eventId.value);
  } catch (error) {
    if (error?.message) {
      store.dispatch(
        'ui/showToast',
        { message: error.message, intent: 'danger' },
        { root: true }
      );
    }
  }
}

async function handleUnregister() {
  try {
    await store.dispatch('events/unregister', eventId.value);
    await ensureAttendanceData();
    await store.dispatch('events/fetchDetail', eventId.value);
  } catch (error) {
    if (error?.message) {
      store.dispatch(
        'ui/showToast',
        { message: error.message, intent: 'danger' },
        { root: true }
      );
    }
  }
}

function validateQuestion() {
  questionErrors.content = questionForm.content ? '' : 'Please enter a question.';
  return !questionErrors.content;
}

async function submitQuestion() {
  if (!validateQuestion()) return;
  questionLoading.value = true;
  try {
    await store.dispatch('questions/create', { eventId: eventId.value, content: questionForm.content });
    questionForm.content = '';
    if (draftId.value) {
      store.dispatch('drafts/deleteDraft', draftId.value);
      draftId.value = null;
    }
    await store.dispatch('events/fetchDetail', eventId.value);
  } catch (error) {
    // toast already shown
  } finally {
    questionLoading.value = false;
  }
}

async function saveQuestionDraft() {
  if (!questionForm.content) {
    questionErrors.content = 'Please enter a question before saving.';
    return;
  }
  const draft = await store.dispatch('drafts/saveQuestionDraft', {
    id: draftId.value,
    eventId: eventId.value,
    content: questionForm.content
  });
  draftId.value = draft.id;
  store.dispatch(
    'ui/showToast',
    { message: 'Question draft saved locally.', intent: 'info' },
    { root: true }
  );
}

function loadDraft(id) {
  const drafts = store.getters['drafts/allDrafts'];
  const draft = drafts.find((item) => item.id === id);
  if (draft && draft.type === 'question' && draft.meta?.eventId === eventId.value) {
    questionForm.content = draft.data.content;
    draftId.value = draft.id;
    store.dispatch(
      'ui/showToast',
      { message: 'Draft loaded. You can edit and submit now.', intent: 'info' },
      { root: true }
    );
  }
}

async function deleteQuestion(questionId) {
  try {
    await store.dispatch('questions/delete', questionId);
    await store.dispatch('events/fetchDetail', eventId.value);
  } catch {
    // handled in store
  }
}

async function upvote(questionId) {
  try {
    await store.dispatch('questions/vote', questionId);
    await store.dispatch('events/fetchDetail', eventId.value);
  } catch {
    // handled
  }
}

async function downvote(questionId) {
  try {
    await store.dispatch('questions/unvote', questionId);
    await store.dispatch('events/fetchDetail', eventId.value);
  } catch {
    // handled
  }
}
</script>

<template>
  <section v-if="eventDetail" class="detail">
    <header class="detail__header">
      <div>
        <p class="detail__eyebrow">Event overview</p>
        <h1 class="detail__title">{{ eventDetail.name }}</h1>
        <p class="detail__meta">
          {{ formatDate(eventDetail.start) }} · {{ eventDetail.location }}
        </p>
      </div>
      <div class="detail__actions">
        <BaseButton variant="secondary" @click="router.back()">Back</BaseButton>
        <BaseButton
          v-if="isOwner"
          variant="ghost"
          @click="router.push({ name: 'EditEvent', params: { id: eventDetail.event_id } })"
        >
          Edit event
        </BaseButton>
        <BaseButton
          v-if="canRegister && !isRegistered"
          variant="primary"
          @click="handleRegister"
        >
          Register
        </BaseButton>
        <BaseButton
          v-else-if="isRegistered"
          variant="ghost"
          @click="handleUnregister"
        >
          Cancel attendance
        </BaseButton>
      </div>
    </header>

    <section class="detail__card">
      <h2>About this event</h2>
      <p class="detail__description">{{ eventDetail.description }}</p>
      <div class="detail__info-grid">
        <div>
          <span class="detail__label">Starts</span>
          <span class="detail__value">{{ formatDate(eventDetail.start) }}</span>
        </div>
        <div>
          <span class="detail__label">Registration closes</span>
          <span class="detail__value">
            {{ eventDetail.close_registration === -1 ? 'Archived' : formatDate(eventDetail.close_registration) }}
          </span>
        </div>
        <div>
          <span class="detail__label">Capacity</span>
          <span class="detail__value">{{ capacityCopy(eventDetail) }}</span>
        </div>
        <div>
          <span class="detail__label">Organized by</span>
          <span class="detail__value">
            {{ eventDetail.creator?.first_name }} {{ eventDetail.creator?.last_name }}
          </span>
        </div>
      </div>
    </section>

    <section v-if="isOwner && eventDetail.attendees" class="detail__card">
      <div class="section-header">
        <h2 class="section-title">Attendee list</h2>
        <p class="section-subtitle">Only visible to the event owner.</p>
      </div>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="attendee in eventDetail.attendees" :key="attendee.user_id">
            <td>{{ attendee.first_name }} {{ attendee.last_name }}</td>
            <td>{{ attendee.email }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="detail__card">
      <div class="section-header">
        <h2 class="section-title">Questions</h2>
        <p class="section-subtitle">
          Crowdsource discussion topics before the event begins.
        </p>
      </div>

      <div v-if="canAskQuestion" class="question-form">
        <BaseTextarea
          v-model="questionForm.content"
          rows="4"
          placeholder="Ask the organizer something helpful..."
        />
        <p v-if="questionErrors.content" class="field-error">{{ questionErrors.content }}</p>
        <div class="question-form__actions">
          <BaseButton variant="ghost" @click="saveQuestionDraft">Save draft</BaseButton>
          <BaseButton
            variant="primary"
            :disabled="questionLoading"
            @click="submitQuestion"
          >
            <span v-if="questionLoading">Sending...</span>
            <span v-else>Submit question</span>
          </BaseButton>
        </div>
      </div>
      <div v-else class="question-form-disabled">
        <p>
          Join the event to submit questions. Only attendees can engage with the Q&amp;A board.
        </p>
      </div>

      <div v-if="eventDetail.questions?.length" class="question-list">
        <article v-for="question in eventDetail.questions" :key="question.question_id" class="question-card">
          <header class="question-card__header">
            <div>
              <h3>{{ question.question }}</h3>
              <p>Asked by {{ question.asked_by.first_name }}</p>
            </div>
            <span class="question-card__votes">{{ question.votes }} votes</span>
          </header>
          <footer class="question-card__actions">
            <BaseButton size="sm" variant="secondary" @click="upvote(question.question_id)">
              Vote
            </BaseButton>
            <BaseButton size="sm" variant="ghost" @click="downvote(question.question_id)">
              Remove vote
            </BaseButton>
            <BaseButton
              v-if="isOwner || Number(question.asked_by.user_id) === Number(currentUser?.user_id)"
              size="sm"
              variant="danger"
              @click="deleteQuestion(question.question_id)"
            >
              Delete
            </BaseButton>
          </footer>
        </article>
      </div>
      <EmptyState
        v-else
        title="No questions yet"
        description="Be the first to start a discussion with the organizer."
      />
    </section>
  </section>
  <EmptyState
    v-else
    title="Event not found"
    description="We couldn’t locate that event. Try returning to the event list."
  >
    <BaseButton variant="primary" @click="router.push({ name: 'EventList' })">
      Return to events
    </BaseButton>
  </EmptyState>
</template>

<style scoped>
.detail {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.detail__header {
  display: flex;
  justify-content: space-between;
  gap: 1.5rem;
  background: var(--color-surface);
  padding: 2rem;
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-card);
}

.detail__eyebrow {
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-text-muted);
  margin: 0;
  font-weight: 700;
  font-size: 0.8rem;
}

.detail__title {
  margin: 0.35rem 0 0.75rem;
  font-size: 2.4rem;
}

.detail__meta {
  color: var(--color-text-muted);
  margin: 0;
}

.detail__actions {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: flex-start;
}

.detail__card {
  background: var(--color-surface);
  padding: 2rem;
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.detail__description {
  margin: 0;
  color: var(--color-text-muted);
  line-height: 1.7;
}

.detail__info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.25rem;
}

.detail__label {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-text-muted);
}

.detail__value {
  display: block;
  margin-top: 0.4rem;
  font-weight: 600;
  color: var(--color-text);
}

.question-form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.question-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

.question-form-disabled {
  padding: 1.5rem;
  border-radius: var(--radius-md);
  background: var(--color-surface-alt);
  color: var(--color-text-muted);
}

.field-error {
  color: var(--color-danger);
  font-size: 0.85rem;
  margin: 0;
}

.question-list {
  display: grid;
  gap: 1.25rem;
}

.question-card {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 1.25rem;
  background: var(--color-surface-alt);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.question-card__header {
  display: flex;
  justify-content: space-between;
  gap: 1.25rem;
}

.question-card__header h3 {
  margin: 0;
  font-size: 1.05rem;
}

.question-card__header p {
  margin: 0.35rem 0 0;
  color: var(--color-text-muted);
}

.question-card__votes {
  font-weight: 700;
  color: var(--color-primary);
}

.question-card__actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
  flex-wrap: wrap;
}

@media (max-width: 768px) {
  .detail__header,
  .detail__card {
    padding: 1.5rem;
  }

  .detail__title {
    font-size: 2rem;
  }

  .detail__actions {
    justify-content: flex-start;
  }
}
</style>
