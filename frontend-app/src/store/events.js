import dayjs from 'dayjs';
import api from '../services/api';

const DEFAULT_LIMIT = 12;

const state = () => ({
  collection: [],
  detailMap: {},
  myEvents: [],
  attendingEvents: [],
  listLoading: false,
  detailLoading: false,
  myLoading: false,
  attendingLoading: false,
  error: null,
  pagination: {
    offset: 0,
    limit: DEFAULT_LIMIT,
    hasMore: false
  },
  lastParams: {}
});

const getters = {
  events: (state) => state.collection,
  getEventById: (state) => (id) => state.detailMap[id] || state.collection.find((e) => e.event_id === id),
  listStatus: (state) => ({ loading: state.listLoading, error: state.error }),
  detailStatus: (state) => ({ loading: state.detailLoading, error: state.error }),
  myEvents: (state) => state.myEvents,
  attendingEvents: (state) => state.attendingEvents,
  myStatus: (state) => ({ loading: state.myLoading }),
  attendingStatus: (state) => ({ loading: state.attendingLoading })
};

const mutations = {
  SET_LIST_LOADING(state, flag) {
    state.listLoading = flag;
    if (flag) state.error = null;
  },
  SET_DETAIL_LOADING(state, flag) {
    state.detailLoading = flag;
    if (flag) state.error = null;
  },
  SET_ERROR(state, message) {
    state.error = message;
  },
  SET_COLLECTION(state, { events, append = false, params }) {
    const normalized = events.map(enrichEvent);
    state.collection = append ? [...state.collection, ...normalized] : normalized;
    state.pagination = {
      offset: params.offset ?? 0,
      limit: params.limit ?? DEFAULT_LIMIT,
      hasMore: normalized.length === (params.limit ?? DEFAULT_LIMIT)
    };
    state.lastParams = params;
  },
  SET_DETAIL(state, event) {
    if (event?.event_id) {
      state.detailMap = { ...state.detailMap, [event.event_id]: enrichEvent(event) };
    }
  },
  CLEAR_COLLECTION(state) {
    state.collection = [];
    state.pagination = { offset: 0, limit: DEFAULT_LIMIT, hasMore: false };
  },
  SET_MY_LOADING(state, flag) {
    state.myLoading = flag;
  },
  SET_ATTENDING_LOADING(state, flag) {
    state.attendingLoading = flag;
  },
  SET_MY_EVENTS(state, events) {
    state.myEvents = events.map(enrichEvent);
  },
  SET_ATTENDING_EVENTS(state, events) {
    state.attendingEvents = events.map(enrichEvent);
  }
};

const actions = {
  async fetchAll({ commit }, params = {}) {
    commit('SET_LIST_LOADING', true);
    try {
      const searchParams = buildSearchParams(params);
      const { data } = await api.get('/search', { params: searchParams });
      const filtered = filterByDateRange(data, params.from, params.to);
      commit('SET_COLLECTION', {
        events: filtered,
        append: params.append,
        params: {
          offset: Number(params.offset ?? 0),
          limit: Number(params.limit ?? DEFAULT_LIMIT),
          status: params.status ?? undefined,
          q: params.q ?? undefined
        }
      });
      return filtered;
    } catch (error) {
      const message = error.message || 'Unable to load events.';
      commit('SET_ERROR', message);
      throw error;
    } finally {
      commit('SET_LIST_LOADING', false);
    }
  },
  async fetchDetail({ commit }, eventId) {
    commit('SET_DETAIL_LOADING', true);
    try {
      const { data } = await api.get(`/event/${eventId}`);
      commit('SET_DETAIL', data);
      return data;
    } catch (error) {
      const message = error.message || 'Unable to load event.';
      commit('SET_ERROR', message);
      throw error;
    } finally {
      commit('SET_DETAIL_LOADING', false);
    }
  },
  async create({ dispatch }, payload) {
    try {
      const { data } = await api.post('/events', payload);
      dispatch(
        'ui/showToast',
        { message: 'Event created successfully.', intent: 'success' },
        { root: true }
      );
      return data;
    } catch (error) {
      dispatch(
        'ui/showToast',
        { message: error.message || 'Unable to create event.', intent: 'danger' },
        { root: true }
      );
      throw error;
    }
  },
  async update({ dispatch }, { eventId, payload }) {
    try {
      await api.patch(`/event/${eventId}`, payload);
      dispatch(
        'ui/showToast',
        { message: 'Event updated successfully.', intent: 'success' },
        { root: true }
      );
      return true;
    } catch (error) {
      dispatch(
        'ui/showToast',
        { message: error.message || 'Unable to update event.', intent: 'danger' },
        { root: true }
      );
      throw error;
    }
  },
  async archive({ dispatch }, eventId) {
    try {
      await api.delete(`/event/${eventId}`);
      dispatch(
        'ui/showToast',
        { message: 'Event archived.', intent: 'info' },
        { root: true }
      );
      return true;
    } catch (error) {
      dispatch(
        'ui/showToast',
        { message: error.message || 'Unable to archive event.', intent: 'danger' },
        { root: true }
      );
      throw error;
    }
  },
  async register({ dispatch }, eventId) {
    try {
      await api.post(`/event/${eventId}`);
      dispatch(
        'ui/showToast',
        { message: 'Registration confirmed.', intent: 'success' },
        { root: true }
      );
      return true;
    } catch (error) {
      dispatch(
        'ui/showToast',
        { message: error.message || 'Unable to register.', intent: 'danger' },
        { root: true }
      );
      throw error;
    }
  },
  async unregister({ dispatch }, eventId) {
    try {
      await api.post(`/event/${eventId}/unregister`);
      dispatch(
        'ui/showToast',
        { message: 'Registration cancelled.', intent: 'info' },
        { root: true }
      );
      return true;
    } catch (error) {
      dispatch(
        'ui/showToast',
        { message: error.message || 'Unable to unregister.', intent: 'danger' },
        { root: true }
      );
      throw error;
    }
  },
  async fetchMyEvents({ commit }) {
    commit('SET_MY_LOADING', true);
    try {
      const { data } = await api.get('/search', {
        params: { status: 'MY_EVENTS', limit: 100, offset: 0 }
      });
      commit('SET_MY_EVENTS', data);
      return data;
    } catch (error) {
      throw error;
    } finally {
      commit('SET_MY_LOADING', false);
    }
  },
  async fetchMyAttendances({ commit }) {
    commit('SET_ATTENDING_LOADING', true);
    try {
      const { data } = await api.get('/search', {
        params: { status: 'ATTENDING', limit: 100, offset: 0 }
      });
      commit('SET_ATTENDING_EVENTS', data);
      return data;
    } catch (error) {
      throw error;
    } finally {
      commit('SET_ATTENDING_LOADING', false);
    }
  }
};

function buildSearchParams(params) {
  const searchParams = {
    limit: params.limit ?? DEFAULT_LIMIT,
    offset: params.offset ?? 0
  };
  if (params.q) searchParams.q = params.q;
  if (params.status) searchParams.status = params.status;
  return searchParams;
}

function filterByDateRange(events, from, to) {
  if (!from && !to) return events;
  const fromTime = from ? dayjs(from).startOf('day').valueOf() : null;
  const toTime = to ? dayjs(to).endOf('day').valueOf() : null;
  return events.filter((event) => {
    const start = Number(event.start);
    if (fromTime && start < fromTime) return false;
    if (toTime && start > toTime) return false;
    return true;
  });
}

function enrichEvent(event) {
  const now = Date.now();
  const start = Number(event.start ?? event.start_date ?? 0);
  const closeReg = Number(event.close_registration ?? 0);
  let status = 'Open';
  if (closeReg === -1) {
    status = 'Archived';
  } else if (now > closeReg) {
    status = 'Closed';
  }
  const numberAttending = event.number_attending ?? event.attendees?.length ?? 0;
  return {
    ...event,
    start,
    close_registration: closeReg,
    status,
    number_attending: numberAttending
  };
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
};
