const ctrl = require('../controllers/question.controller');

module.exports = (app) => {
  app.post('/event/:event_id/question', ctrl.ask);          // 提问:contentReference[oaicite:96]{index=96}:contentReference[oaicite:97]{index=97}
  app.delete('/question/:question_id', ctrl.remove);         // 删问题:contentReference[oaicite:98]{index=98}
  app.post('/question/:question_id/vote', ctrl.upvote);      // 赞成票:contentReference[oaicite:99]{index=99}
  app.delete('/question/:question_id/vote', ctrl.downvote);  // 反对票:contentReference[oaicite:100]{index=100}
};
