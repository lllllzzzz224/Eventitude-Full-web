<script setup>
import { computed } from 'vue';
import dayjs from 'dayjs';
import BaseButton from './BaseButton.vue';

const props = defineProps({
  event: {
    type: Object,
    required: true
  },
  canRegister: {
    type: Boolean,
    default: false
  },
  isRegistered: {
    type: Boolean,
    default: false
  },
  isOwner: {
    type: Boolean,
    default: false
  },
  actionInFlight: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['view', 'register', 'unregister', 'edit']);

const computedStart = computed(() => dayjs(props.event.start).format('MMM D, YYYY HH:mm'));
const computedClose = computed(() =>
  props.event.close_registration === -1
    ? 'Archived'
    : dayjs(props.event.close_registration).format('MMM D, YYYY HH:mm')
);

const statusBadgeClass = computed(() => {
  if (props.event.status === 'Archived') return 'badge--archived';
  if (props.event.status === 'Closed') return 'badge--closed';
  return 'badge--open';
});

const capacityCopy = computed(() => {
  const capacity = props.event.max_attendees;
  if (capacity === -1) return 'Unlimited seats';
  return `${props.event.number_attending ?? 0} / ${capacity} attending`;
});

const primaryActionLabel = computed(() => {
  if (props.isOwner) return 'Manage';
  if (props.isRegistered) return 'Cancel attendance';
  return 'Register';
});

function handlePrimaryAction() {
  if (props.isOwner) {
    emit('edit', props.event.event_id);
  } else if (props.isRegistered) {
    emit('unregister', props.event.event_id);
  } else {
    emit('register', props.event.event_id);
  }
}
</script>

<template>
  <article class="event-card">
    <header class="event-card__header">
      <div>
        <h3 class="event-card__title">{{ event.name }}</h3>
        <p class="event-card__meta">
          <span>{{ computedStart }}</span> · <span>{{ event.location }}</span>
        </p>
      </div>
      <span class="badge" :class="statusBadgeClass">{{ event.status }}</span>
    </header>
    <p class="event-card__description">
      {{ event.description }}
    </p>
    <dl class="event-card__stats">
      <div>
        <dt>Registration closes</dt>
        <dd>{{ computedClose }}</dd>
      </div>
      <div>
        <dt>Capacity</dt>
        <dd>{{ capacityCopy }}</dd>
      </div>
      <div>
        <dt>Organizer</dt>
        <dd>{{ event.creator?.first_name ?? 'N/A' }}</dd>
      </div>
    </dl>
    <footer class="event-card__footer">
      <BaseButton variant="secondary" size="sm" @click="emit('view', event.event_id)">
        View Details
      </BaseButton>
      <BaseButton
        v-if="canRegister || isRegistered || isOwner"
        :variant="isRegistered ? 'ghost' : isOwner ? 'secondary' : 'primary'"
        size="sm"
        :disabled="actionInFlight"
        @click="handlePrimaryAction"
      >
        <span v-if="actionInFlight">Please wait...</span>
        <span v-else>{{ primaryActionLabel }}</span>
      </BaseButton>
      <slot name="actions" :event="event" />
    </footer>
  </article>
</template>

<style scoped>
.event-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.event-card__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
}

.event-card__title {
  font-size: 1.35rem;
  margin-bottom: 0.35rem;
}

.event-card__meta {
  color: var(--color-text-muted);
  font-size: 0.95rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.event-card__description {
  color: var(--color-text-muted);
  line-height: 1.6;
}

.event-card__stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 0.75rem;
}

.event-card__stats dt {
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
}

.event-card__stats dd {
  margin: 0.15rem 0 0;
  font-weight: 600;
}

.event-card__footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.65rem;
}

.badge {
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  font-weight: 600;
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.badge--open {
  background: rgba(22, 163, 74, 0.15);
  color: #15803d;
}

.badge--closed {
  background: rgba(234, 179, 8, 0.2);
  color: #b45309;
}

.badge--archived {
  background: rgba(148, 163, 184, 0.2);
  color: #475569;
}

@media (max-width: 680px) {
  .event-card {
    padding: 1.25rem;
  }

  .event-card__footer {
    justify-content: flex-start;
  }
}
</style>
