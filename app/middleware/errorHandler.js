// app/middleware/errorHandler.js

module.exports = function errorHandler(err, req, res, next) {
  console.error(err); // 打印错误信息

  // 检查错误是否是验证错误（Joi validation）
  if (err.isJoi) {
    return res.status(400).json({ error_message: err.details[0].message });
  }

  // 统一返回500错误
  res.status(500).json({ error_message: 'Internal Server Error' });
};
