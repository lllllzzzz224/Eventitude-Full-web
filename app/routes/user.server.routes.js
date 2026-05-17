const ctrl = require('../controllers/user.controller');

module.exports = (app) => {
  app.post('/users', ctrl.register);       // 注册:contentReference[oaicite:43]{index=43}
  app.post('/login', ctrl.login);          // 登录:contentReference[oaicite:44]{index=44}
  app.post('/logout', ctrl.logout);        // 登出:contentReference[oaicite:45]{index=45}
};
