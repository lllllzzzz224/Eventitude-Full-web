import api from '../services/api';

function readSession() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('auth_user');
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function persistSession(session) {
  if (typeof window === 'undefined') return;
  try {
    if (!session || !session.token) {
      localStorage.removeItem('auth_user');
      localStorage.removeItem('token');
    } else {
      const payload = {
        token: session.token,
        user: session.user
      };
      localStorage.setItem('auth_user', JSON.stringify(payload));
      localStorage.setItem('token', session.token);
    }
  } catch {
    // ignore storage errors
  }
}

const initialSession = readSession();

const state = () => ({
  token: initialSession?.token ?? null,
  user: initialSession?.user ?? null,
  loading: false,
  error: null
});

const getters = {
  isAuthenticated: (state) => !!state.token,
  authToken: (state) => state.token,
  currentUser: (state) => state.user,
  authStatus: (state) => ({ loading: state.loading, error: state.error })
};

const mutations = {
  SET_LOADING(state, flag) {
    state.loading = flag;
    if (flag) state.error = null;
  },
  SET_ERROR(state, message) {
    state.error = message;
  },
  SET_SESSION(state, payload) {
    state.token = payload?.token ?? null;
    state.user = payload?.user ?? null;
    persistSession({ token: state.token, user: state.user });
  },
  CLEAR_SESSION(state) {
    state.token = null;
    state.user = null;
    state.loading = false;
    state.error = null;
    persistSession(null);
  }
};

const actions = {
  initSession({ commit }) {
    const session = readSession();
    if (session?.token) {
      commit('SET_SESSION', session);
    } else {
      commit('CLEAR_SESSION');
    }
  },
  async login({ commit, dispatch }, credentials) {
    commit('SET_LOADING', true);
    try {
      const { data } = await api.post('/login', credentials);
      const session = {
        token: data.session_token,
        user: {
          user_id: data.user_id,
          email: credentials.email
        }
      };
      commit('SET_SESSION', session);
      dispatch(
        'ui/showToast',
        { message: 'Signed in successfully.', intent: 'success' },
        { root: true }
      );
      return data;
    } catch (error) {
      const message = error.message || 'Unable to sign in.';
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
  async register({ commit, dispatch }, payload) {
    commit('SET_LOADING', true);
    try {
      await api.post('/users', payload);
      dispatch(
        'ui/showToast',
        { message: 'Registration successful. Please sign in.', intent: 'success' },
        { root: true }
      );
      return true;
    } catch (error) {
      const message = error.message || 'Unable to register.';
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
  async logout({ commit, dispatch, state }) {
    if (!state.token) {
      commit('CLEAR_SESSION');
      return;
    }
    commit('SET_LOADING', true);
    try {
      await api.post('/logout');
    } catch {
      // ignore logout errors
    } finally {
      commit('CLEAR_SESSION');
      dispatch(
        'ui/showToast',
        { message: 'Signed out.', intent: 'info' },
        { root: true }
      );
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
