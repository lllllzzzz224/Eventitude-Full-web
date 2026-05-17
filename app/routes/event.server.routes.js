const ctrl = require('../controllers/event.controller');

module.exports = (app) => {
  app.post('/events', ctrl.create);                 // 创建
  app.patch('/event/:event_id', ctrl.update);       // 更新
  app.delete('/event/:event_id', ctrl.remove);      // 归档删除
  app.post('/event/:event_id', ctrl.register);      // 报名
  app.post('/event/:event_id/unregister', ctrl.unregister);      // 取消报名（使用POST避免与删除冲突）
  app.get('/event/:event_id', ctrl.getOne);         // 详情
  app.get('/search', ctrl.search);                  // 搜索/分页
};
