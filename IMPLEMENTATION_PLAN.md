# 用户登录功能实现计划

## 需求总结
- 多用户隔离：不同用户只能看到自己的交易数据
- 邮箱 + 密码注册/登录
- Session Cookie 管理
- 暂不实现找回密码功能

## 实现步骤

### 1. 后端数据库改造
**文件**: `server/server.js`

- 添加 `users` 表（id, email, password_hash, created_at）
- 添加 `sessions` 表（id, user_id, session_token, expires_at）
- 修改 `transactions` 表：添加 `user_id` 字段
- 修改 `budget` 表：添加 `user_id` 字段，调整主键

### 2. 后端认证 API
**文件**: `server/server.js`

添加依赖：
- `bcrypt`：密码哈希
- `express-session`：session 管理
- `uuid`：生成 session token

新增 API 端点：
- `POST /api/auth/register`：注册（邮箱、密码）
- `POST /api/auth/login`：登录
- `POST /api/auth/logout`：登出
- `GET /api/auth/me`：获取当前用户信息

### 3. 后端中间件
**文件**: `server/server.js`

- 添加认证中间件：验证 session，将 user_id 注入 req
- 保护所有 `/api/transactions` 和 `/api/budget` 端点

### 4. 修改现有 API
**文件**: `server/server.js`

- `GET /api/transactions`：添加 `WHERE user_id = ?` 过滤
- `POST /api/transactions`：插入时自动添加 `user_id`
- `DELETE /api/transactions/:id`：添加 `WHERE user_id = ?` 防止跨用户删除
- `GET /api/budget`：添加 `WHERE user_id = ?` 过滤
- `POST /api/budget`：插入时自动添加 `user_id`

### 5. 前端登录/注册页面
**新文件**: `client/src/components/Auth.jsx`

- 登录表单（邮箱、密码）
- 注册表单（邮箱、密码、确认密码）
- 表单切换逻辑

### 6. 前端状态管理
**文件**: `client/src/App.jsx`

- 添加 `user` 和 `isAuthenticated` 状态
- 启动时调用 `/api/auth/me` 检查登录状态
- 未登录时显示 Auth 组件
- 已登录时显示原有界面

### 7. 前端 API 调用更新
**文件**: `client/src/App.jsx`

- 所有 fetch 请求添加 `credentials: 'include'` 以携带 cookie
- 处理 401 错误：清除登录状态，返回登录页

### 8. 前端登出功能
**文件**: `client/src/components/Sidebar.jsx`

- 添加登出按钮
- 调用 `/api/auth/logout`，清除前端状态

## 技术细节

### 密码安全
- 使用 bcrypt 哈希，salt rounds = 10
- 不存储明文密码

### Session 管理
- express-session 配置：
  - secret: 环境变量或随机生成
  - httpOnly: true
  - secure: false（开发环境）
  - maxAge: 7 天

### 邮箱验证
- 简单正则验证格式
- 数据库唯一约束

## 文件清单

**修改**:
- `server/server.js`
- `server/package.json`
- `client/src/App.jsx`
- `client/src/components/Sidebar.jsx`

**新增**:
- `client/src/components/Auth.jsx`
- `client/src/components/Auth.css`（可选）

## 测试要点
1. 注册新用户
2. 登录/登出
3. 用户 A 看不到用户 B 的数据
4. 未登录访问 API 返回 401
5. Session 过期后自动跳转登录页
