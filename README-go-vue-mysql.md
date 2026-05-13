# Go + Vue3 + MySQL + Redis 基础管理系统

这是新版基础管理系统，和现有 Node demo 并行存在。

## 目录

```text
backend/      Go + Gin + GORM API 服务
frontend/     Vue3 + Vite + Element Plus 前端
docker-compose.yml
.env.example
CONFIG.md
```

## 本地启动

1. 准备环境变量

```powershell
Copy-Item .env.example .env
```

2. 启动 MySQL 和 Redis

```powershell
docker compose up -d mysql redis
```

3. 启动 Go 后端

```powershell
cd backend
$env:GOPROXY="https://goproxy.cn,direct"
go mod tidy
go run .
```

后端默认监听：

```text
http://localhost:8080
```

4. 启动 Vue 前端

```powershell
cd frontend
npm install
npm run dev
```

前端默认监听：

```text
http://localhost:5173
```

## 默认后台账号

首次启动后端时，如果 `admin_users` 表为空，会自动创建默认管理员：

```text
账号：admin
密码：admin123456
```

后台登录页需要输入图形验证码。验证码由后端生成，答案存入 Redis，有效期默认 120 秒，验证成功后立即失效。

## 页面

```text
/                 公开用户页面
/admin/login      后台登录
/admin            后台入口，未登录会跳转登录页
/admin/dashboard  后台工作台
```

## API

```text
GET  /api/captcha
GET  /api/admin/health
POST /api/admin/auth/login
POST /api/admin/auth/logout
GET  /api/admin/auth/me
```

登录成功后，后端会写入 `admin_token` HttpOnly Cookie。前端通过 Vite 代理访问 `/api`，本地开发时不需要把 JWT 存到 localStorage。
