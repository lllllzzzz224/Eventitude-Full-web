const state = () => ({
  loading: {},
  toasts: [],
  modal: null
});

const getters = {
  isLoading: (state) => (key = 'global') => !!state.loading[key],
  activeToasts: (state) => state.toasts,
  activeModal: (state) => state.modal
};

const mutations = {
  SET_LOADING(state, { key, value }) {
    state.loading = { ...state.loading, [key]: value };
  },
  ADD_TOAST(state, toast) {
    state.toasts = [...state.toasts, toast];
  },
  REMOVE_TOAST(state, id) {
    state.toasts = state.toasts.filter((toast) => toast.id !== id);
  },
  SET_MODAL(state, payload) {
    state.modal = payload;
  }
};

let toastSeed = 0;

const actions = {
  setLoading({ commit }, payload) {
    commit('SET_LOADING', payload);
  },
  showToast({ commit }, { message, intent = 'info', duration = 4000 }) {
    const id = `toast-${Date.now()}-${toastSeed++}`;
    commit('ADD_TOAST', { id, message, intent });
    if (duration > 0) {
      setTimeout(() => {
        commit('REMOVE_TOAST', id);
      }, duration);
    }
    return id;
  },
  dismissToast({ commit }, id) {
    commit('REMOVE_TOAST', id);
  },
  openModal({ commit }, modal) {
    commit('SET_MODAL', modal);
  },
  closeModal({ commit }) {
    commit('SET_MODAL', null);
  }
};

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
};
