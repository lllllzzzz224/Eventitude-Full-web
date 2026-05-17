import { createStore } from 'vuex';
import auth from './auth';
import events from './events';
import questions from './questions';
import drafts from './drafts';
import ui from './ui';

const store = createStore({
  modules: {
    auth,
    events,
    questions,
    drafts,
    ui
  }
});

export default store;
