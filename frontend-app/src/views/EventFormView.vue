<script setup>
import { reactive, computed, ref, onMounted, watch } from 'vue';
import { useStore } from 'vuex';
import { useRoute, useRouter } from 'vue-router';
import dayjs from 'dayjs';
import BaseButton from '../components/BaseButton.vue';
import BaseInput from '../components/BaseInput.vue';
import BaseTextarea from '../components/BaseTextarea.vue';
import FormField from '../components/FormField.vue';

const store = useStore();
const route = useRoute();
const router = useRouter();

const isEditMode = computed(() => !!route.params.id);
const eventId = computed(() => (isEditMode.value ? Number(route.params.id) : null));

const form = reactive({
  name: '',
  description: '',
  location: '',
  start: '',
  close_registration: '',
  max_attendees: 10
});

const errors = reactive({
  name: '',
  description: '',
  location: '',
  start: '',
  close_registration: '',
  max_attendees: ''
});

const saving = ref(false);
const draftId = ref(null);

const detail = computed(() =>
  eventId.value ? store.getters['events/getEventById'](eventId.value) : null
);

async function hydrate() {
  if (isEditMode.value && !detail.value) {
    await store.dispatch('events/fetchDetail', eventId.value);
  }
  if (detail.value) {
    populateForm(detail.value);
  }
}

function populateForm(event) {
  form.name = event.name;
  form.description = event.description;
  form.location = event.location;
  form.start = toInputDate(event.start);
  form.close_registration = event.close_registration === -1 ? '' : toInputDate(event.close_registration);
  form.max_attendees = event.max_attendees;
}

function toInputDate(timestamp) {
  return dayjs(Number(timestamp)).format('YYYY-MM-DDTHH:mm');
}

function validate() {
  errors.name = form.name ? '' : 'Name is required.';
  errors.description = form.description ? '' : 'Description is required.';
  errors.location = form.location ? '' : 'Location is required.';
  errors.start = form.start ? '' : 'Start time is required.';
  errors.close_registration = form.close_registration ? '' : 'Registration close time is required.';
  errors.max_attendees =
    Number(form.max_attendees) >= 1 ? '' : 'Please provide a capacity of at least 1.';

  if (form.start && dayjs(form.start).valueOf() <= Date.now()) {
    errors.start = 'Start time must be in the future.';
  }
  if (
    form.start &&
    form.close_registration &&
    dayjs(form.close_registration).valueOf() > dayjs(form.start).valueOf()
  ) {
    errors.close_registration = 'Registration cannot end after the event starts.';
  }
  return Object.values(errors).every((msg) => !msg);
}

function buildPayload() {
  return {
    name: form.name,
    description: form.description,
    location: form.location,
    start: dayjs(form.start).valueOf(),
    close_registration: dayjs(form.close_registration).valueOf(),
    max_attendees: Number(form.max_attendees)
  };
}

async function handleSubmit() {
  if (!validate()) return;
  saving.value = true;
  const payload = buildPayload();
  try {
    if (isEditMode.value) {
      await store.dispatch('events/update', { eventId: eventId.value, payload });
      if (draftId.value) {
        store.dispatch('drafts/deleteDraft', draftId.value);
      }
      await store.dispatch('events/fetchDetail', eventId.value);
      router.push({ name: 'EventDetail', params: { id: eventId.value } });
    } else {
      const { event_id } = await store.dispatch('events/create', payload);
      if (draftId.value) {
        store.dispatch('drafts/deleteDraft', draftId.value);
      }
      await store.dispatch('events/fetchDetail', event_id);
      router.push({ name: 'EventDetail', params: { id: event_id } });
    }
  } catch {
    // handled by store toast
  } finally {
    saving.value = false;
  }
}

async function saveDraft() {
  const payload = {
    name: form.name,
    description: form.description,
    location: form.location,
    start: form.start,
    close_registration: form.close_registration,
    max_attendees: form.max_attendees
  };
  const draft = await store.dispatch('drafts/saveEventDraft', {
    id: draftId.value,
    eventId: eventId.value,
    data: payload
  });
  draftId.value = draft.id;
  store.dispatch(
    'ui/showToast',
    { message: 'Event draft saved locally.', intent: 'info' },
    { root: true }
  );
}

function loadDraft(id) {
  const drafts = store.getters['drafts/allDrafts'];
  const draft = drafts.find((item) => item.id === id);
  if (draft && draft.type === 'event') {
    draftId.value = draft.id;
    form.name = draft.data.name;
    form.description = draft.data.description;
    form.location = draft.data.location;
    form.start = draft.data.start;
    form.close_registration = draft.data.close_registration;
    form.max_attendees = draft.data.max_attendees;
    store.dispatch(
      'ui/showToast',
      { message: 'Draft loaded into the form.', intent: 'info' },
      { root: true }
    );
  }
}

watch(
  () => route.query.draftId,
  (id) => {
    if (id) loadDraft(String(id));
  },
  { immediate: true }
);

onMounted(async () => {
  await hydrate();
  if (!isEditMode.value && !route.query.draftId) {
    // look for latest unspecific event draft
    const drafts = store.getters['drafts/eventDrafts'];
    if (drafts.length) {
      loadDraft(drafts[0].id);
    }
  }
});
</script>

<template>
  <section class="form-page">
    <header class="form-page__header">
      <div>
        <h1 class="section-title">
          {{ isEditMode ? 'Edit event' : 'Create a new event' }}
        </h1>
        <p class="section-subtitle">
          Provide the essential details so attendees know what to expect.
        </p>
      </div>
      <div class="form-page__actions">
        <BaseButton variant="ghost" @click="router.back()">Cancel</BaseButton>
        <BaseButton variant="secondary" @click="saveDraft">Save draft</BaseButton>
      </div>
    </header>

    <form class="form-card" @submit.prevent="handleSubmit">
      <FormField label="Event title" for="name" required :error="errors.name">
        <BaseInput
          id="name"
          v-model="form.name"
          placeholder="Give your event a descriptive title"
        />
      </FormField>

      <FormField label="Description" for="description" required :error="errors.description">
        <BaseTextarea
          id="description"
          v-model="form.description"
          rows="6"
          placeholder="Provide context, agenda, and expectations for attendees"
        />
      </FormField>

      <FormField label="Location" for="location" required :error="errors.location">
        <BaseInput
          id="location"
          v-model="form.location"
          placeholder="Include venue or virtual meeting link"
        />
      </FormField>

      <div class="form-grid">
        <FormField label="Start date/time" for="start" required :error="errors.start">
          <BaseInput id="start" v-model="form.start" type="datetime-local" />
        </FormField>
        <FormField
          label="Registration closes"
          for="close_registration"
          required
          :error="errors.close_registration"
        >
          <BaseInput id="close_registration" v-model="form.close_registration" type="datetime-local" />
        </FormField>
      </div>

      <FormField
        label="Maximum attendees"
        for="max_attendees"
        required
        :error="errors.max_attendees"
        hint="Set a reasonable limit for how many people can join."
      >
        <BaseInput id="max_attendees" v-model="form.max_attendees" type="number" min="1" />
      </FormField>

      <BaseButton variant="primary" type="submit" :disabled="saving">
        <span v-if="saving">{{ isEditMode ? 'Updating...' : 'Creating...' }}</span>
        <span v-else>{{ isEditMode ? 'Save changes' : 'Create event' }}</span>
      </BaseButton>
    </form>
  </section>
</template>

<style scoped>
.form-page {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.form-page__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1.5rem;
}

.form-page__actions {
  display: flex;
  gap: 0.75rem;
}

.form-card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-card);
  padding: 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1.25rem;
}

@media (max-width: 768px) {
  .form-page__header {
    flex-direction: column;
    align-items: flex-start;
  }

  .form-page__actions {
    width: 100%;
    justify-content: flex-start;
  }

  .form-card {
    padding: 1.5rem;
  }
}
</style>
