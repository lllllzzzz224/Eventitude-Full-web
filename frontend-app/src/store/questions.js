import api from '../services/api';

const state = () => ({
  loading: false,
  error: null
});

const getters = {
  requestStatus: (state) => ({ loading: state.loading, error: state.error })
};

const mutations = {
  SET_LOADING(state, flag) {
    state.loading = flag;
    if (flag) state.error = null;
  },
  SET_ERROR(state, message) {
    state.error = message;
  }
};

const actions = {
  async create({ commit, dispatch }, { eventId, content }) {
    commit('SET_LOADING', true);
    try {
      const { data } = await api.post(`/event/${eventId}/question`, { question: content });
      dispatch(
        'ui/showToast',
        { message: 'Question submitted.', intent: 'success' },
        { root: true }
      );
      return data;
    } catch (error) {
      const message = error.message || 'Unable to submit question.';
      commit('SET_ERROR', message);
      dispatch(
        'ui/showToast',
        { message, intent: 'danger' },
        { root: true }
      );
      throw error;
    } finally {
      commit('SET_LOADING', false);
    }
  },
  async delete({ commit, dispatch }, questionId) {
    commit('SET_LOADING', true);
    try {
      await api.delete(`/question/${questionId}`);
      dispatch(
        'ui/showToast',
        { message: 'Question removed.', intent: 'info' },
        { root: true }
      );
      return true;
    } catch (error) {
      const message = error.message || 'Unable to delete question.';
      commit('SET_ERROR', message);
      dispatch(
        'ui/showToast',
        { message, intent: 'danger' },
        { root: true }
      );
      throw error;
    } finally {
      commit('SET_LOADING', false);
    }
  },
  async vote({ commit, dispatch }, questionId) {
    commit('SET_LOADING', true);
    try {
      await api.post(`/question/${questionId}/vote`);
      dispatch(
        'ui/showToast',
        { message: 'Vote recorded.', intent: 'success' },
        { root: true }
      );
      return true;
    } catch (error) {
      const message = error.message || 'Unable to vote.';
      commit('SET_ERROR', message);
      dispatch(
        'ui/showToast',
        { message, intent: 'danger' },
        { root: true }
      );
      throw error;
    } finally {
      commit('SET_LOADING', false);
    }
  },
  async unvote({ commit, dispatch }, questionId) {
    commit('SET_LOADING', true);
    try {
      await api.delete(`/question/${questionId}/vote`);
      dispatch(
        'ui/showToast',
        { message: 'Vote removed.', intent: 'info' },
        { root: true }
      );
      return true;
    } catch (error) {
      const message = error.message || 'Unable to remove vote.';
      commit('SET_ERROR', message);
      dispatch(
        'ui/showToast',
        { message, intent: 'danger' },
        { root: true }
      );
      throw error;
    } finally {
      commit('SET_LOADING', false);
    }
  }
};

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
};
