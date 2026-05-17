import { v4 as uuid } from 'uuid';

const STORAGE_KEY = 'eventitude_drafts';

const state = () => ({
  items: loadDrafts()
});

const getters = {
  allDrafts: (state) =>
    [...state.items].sort((a, b) => b.createdAt - a.createdAt),
  eventDrafts: (state) =>
    state.items.filter((item) => item.type === 'event'),
  questionDrafts: (state) =>
    state.items.filter((item) => item.type === 'question')
};

const mutations = {
  SET_ITEMS(state, items) {
    state.items = items;
    persistDrafts(state.items);
  },
  UPSERT_ITEM(state, draft) {
    const existingIndex = state.items.findIndex((item) => item.id === draft.id);
    if (existingIndex >= 0) {
      const preserved = state.items[existingIndex];
      state.items.splice(existingIndex, 1, {
        ...draft,
        createdAt: preserved.createdAt
      });
    } else {
      state.items = [{ ...draft }, ...state.items];
    }
    persistDrafts(state.items);
  },
  REMOVE_ITEM(state, id) {
    state.items = state.items.filter((item) => item.id !== id);
    persistDrafts(state.items);
  },
  CLEAR(state) {
    state.items = [];
    persistDrafts([]);
  }
};

const actions = {
  init({ commit }) {
    commit('SET_ITEMS', loadDrafts());
  },
  saveEventDraft({ commit }, { id, data, eventId }) {
    const draft = {
      id: id || uuid(),
      type: 'event',
      data: {
        ...data
      },
      meta: {
        eventId: eventId ?? null
      },
      createdAt: Date.now()
    };
    commit('UPSERT_ITEM', draft);
    return draft;
  },
  saveQuestionDraft({ commit }, { id, eventId, content }) {
    const draft = {
      id: id || uuid(),
      type: 'question',
      data: {
        content
      },
      meta: {
        eventId
      },
      createdAt: Date.now()
    };
    commit('UPSERT_ITEM', draft);
    return draft;
  },
  deleteDraft({ commit }, id) {
    commit('REMOVE_ITEM', id);
  },
  clear({ commit }) {
    commit('CLEAR');
  }
};

function loadDrafts() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      createdAt: item.createdAt ?? Date.now()
    }));
  } catch {
    return [];
  }
}

function persistDrafts(items) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
};
