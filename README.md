# Eventitude Full Stack Web

一个基于 `Node.js + Express + SQLite + Vue3 + Vite` 的活动管理全栈项目。

项目支持用户注册登录、活动创建与报名、活动检索、提问与投票等核心功能，适合作为课程作业与全栈实践项目。

## 功能概览

- 用户系统：注册、登录、登出
- 活动系统：创建活动、修改活动、删除活动、报名/取消报名、活动详情查询
- 搜索系统：活动搜索与分页
- 问答系统：活动下提问、删除问题、问题投票/取消投票
- 安全能力：`helmet`、`cors`、登录限流（`express-rate-limit`）、JWT 鉴权中间件

## 技术栈

### 后端

- Node.js
- Express
- SQLite3
- Joi（请求校验）
- JWT + bcryptjs（认证与密码加密）
- Mocha + Chai（测试）

### 前端

- Vue 3
- Vue Router
- Vuex
- Axios
- Vite

## 项目结构

当前代码目录主要分为两个部分：

```text
backend-server/   # Git 仓库根目录（后端主工程，含 API、DB、测试）
frontend-app/     # 前端独立工程（Vue3 + Vite）
```

后端关键目录：

```text
backend-server/
  app/
    controllers/  # 业务控制器（users/events/questions）
    middleware/   # 鉴权与错误处理
    models/       # 数据访问层
    routes/       # 路由定义
    validation/   # Joi 参数校验
  tests/          # 接口与数据库相关测试
  database.js     # SQLite 初始化与建表逻辑
  server.js       # 服务入口
```

## 本地运行

### 1) 启动后端（`backend-server`）

```bash
cd backend-server
npm install
npm run dev:backend
```

默认端口：`3333`

### 2) 启动前端（`frontend-app`）

```bash
cd frontend-app
npm install
npm run dev
```

前端开发端口由 Vite 分配（通常 `5173`）。

## 后端脚本

在 `backend-server` 目录可用：

- `npm run dev:backend`：启动后端开发服务（nodemon）
- `npm run dev:frontend`：启动前端（当你使用仓库内的 Vite 配置时）
- `npm run dev`：并行启动前后端
- `npm run test`：运行测试
- `npm run wipe`：刷新测试数据库

## API 概览

### 用户

- `POST /users`：用户注册
- `POST /login`：用户登录（带限流）
- `POST /logout`：用户登出

### 活动

- `POST /events`：创建活动
- `PATCH /event/:event_id`：更新活动
- `DELETE /event/:event_id`：删除活动
- `POST /event/:event_id`：报名活动
- `POST /event/:event_id/unregister`：取消报名
- `GET /event/:event_id`：获取活动详情
- `GET /search`：活动搜索/分页

### 提问与投票

- `POST /event/:event_id/question`：在活动下提问
- `DELETE /question/:question_id`：删除问题
- `POST /question/:question_id/vote`：问题投票
- `DELETE /question/:question_id/vote`：取消投票

## 数据库

默认使用 SQLite，本地数据库文件为：

- `backend-server/db.sqlite`

初始化时自动创建以下表：

- `users`
- `events`
- `attendees`
- `questions`
- `votes`

## 说明

- 根路径 `GET /` 可用于健康检查，返回服务存活状态。
- 生产环境部署前，建议补充 `.env` 配置、日志策略、错误追踪以及跨域白名单。
