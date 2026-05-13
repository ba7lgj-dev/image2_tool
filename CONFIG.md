# 基础配置说明

本文档记录当前 Go + Vue3 + MySQL + Redis 基础管理系统的本地开发配置。当前配置只适合本地开发，生产环境必须修改数据库密码、默认后台密码和 `JWT_SECRET`。

## 当前已启用配置

### 本地访问地址

| 服务 | 地址 |
| --- | --- |
| Vue 前端 | `http://127.0.0.1:5173` |
| Go 后端 API | `http://127.0.0.1:8080` |
| MySQL | `127.0.0.1:3306` |
| Redis | `127.0.0.1:6379` |

### 后台默认账号

| 配置项 | 值 |
| --- | --- |
| 用户名 | `admin` |
| 密码 | `admin123456` |

后端首次启动时，如果 `admin_users` 表为空，会自动创建该管理员账号。密码会以 bcrypt 哈希后写入数据库，不会明文保存到 `admin_users` 表。

### MySQL

| 配置项 | 值 |
| --- | --- |
| Docker 镜像 | `mysql:8.4` |
| 当前容器内版本 | `mysql  Ver 8.4.9 for Linux on x86_64 (MySQL Community Server - GPL)` |
| 容器名 | `image2-tool-mysql` |
| 宿主机端口 | `3306` |
| 容器端口 | `3306` |
| 数据库名 | `image2_tool` |
| 应用账号 | `image2_app` |
| 应用密码 | `image2_app_password` |
| Root 密码 | `image2_root_password` |
| 时区 | `Asia/Shanghai` |
| Docker 数据卷 | `image2_tool_mysql` |

后端使用的 MySQL DSN：

```env
MYSQL_DSN=image2_app:image2_app_password@tcp(127.0.0.1:3306)/image2_tool?charset=utf8mb4&parseTime=True&loc=Local
```

### Redis

| 配置项 | 值 |
| --- | --- |
| Docker 镜像 | `redis:7.4-alpine` |
| 当前容器内版本 | `Redis server v=7.4.9` |
| 容器名 | `image2-tool-redis` |
| 宿主机端口 | `6379` |
| 容器端口 | `6379` |
| 默认用户名 | 无 |
| 默认密码 | 空 |
| DB | `0` |
| Docker 数据卷 | `image2_tool_redis` |
| 当前用途 | 图形验证码答案存储、健康检查 |

后端使用的 Redis 配置：

```env
REDIS_ADDR=127.0.0.1:6379
REDIS_PASSWORD=
REDIS_DB=0
```

### 图形验证码

| 配置项 | 值 |
| --- | --- |
| 接口 | `GET /api/captcha` |
| 使用场景 | 后台管理员登录 |
| 存储位置 | Redis |
| Redis key | `captcha:{captchaId}` |
| 有效期 | `120` 秒 |
| 图片宽度 | `120` |
| 图片高度 | `40` |
| 使用规则 | 验证成功后立即删除，一次性使用 |

验证码环境变量：

```env
CAPTCHA_TTL_SECONDS=120
CAPTCHA_WIDTH=120
CAPTCHA_HEIGHT=40
```

### Go 后端

| 配置项 | 值 |
| --- | --- |
| 本机 Go 版本 | `go1.26.3 windows/amd64` |
| `go.mod` 声明版本 | `go 1.24` |
| 默认监听地址 | `:8080` |
| 本地 API 地址 | `http://127.0.0.1:8080` |

主要依赖：

| 依赖 | 版本 |
| --- | --- |
| `github.com/gin-gonic/gin` | `v1.10.1` |
| `github.com/gin-contrib/cors` | `v1.7.6` |
| `gorm.io/gorm` | `v1.25.12` |
| `gorm.io/driver/mysql` | `v1.5.7` |
| `github.com/golang-jwt/jwt/v5` | `v5.2.1` |
| `github.com/joho/godotenv` | `v1.5.1` |
| `github.com/mojocn/base64Captcha` | `v1.3.8` |
| `github.com/redis/go-redis/v9` | `v9.19.0` |
| `golang.org/x/crypto` | `v0.39.0` |

后端环境变量：

```env
APP_ENV=local
HTTP_ADDR=:8080
MYSQL_DSN=image2_app:image2_app_password@tcp(127.0.0.1:3306)/image2_tool?charset=utf8mb4&parseTime=True&loc=Local
REDIS_ADDR=127.0.0.1:6379
REDIS_PASSWORD=
REDIS_DB=0
JWT_SECRET=change-this-secret-before-deploy
JWT_EXPIRES_HOURS=24
CAPTCHA_TTL_SECONDS=120
CAPTCHA_WIDTH=120
CAPTCHA_HEIGHT=40
DEFAULT_ADMIN_USERNAME=admin
DEFAULT_ADMIN_PASSWORD=admin123456
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### Vue 前端

| 配置项 | 值 |
| --- | --- |
| Node.js | `v24.15.0` |
| npm | `11.12.1` |
| Vite 开发地址 | `http://127.0.0.1:5173` |
| API 代理目标 | `http://127.0.0.1:8080` |

主要依赖：

| 依赖 | 版本 |
| --- | --- |
| `vue` | `^3.5.13` |
| `vite` | `^6.0.7` |
| `@vitejs/plugin-vue` | `^5.2.1` |
| `element-plus` | `^2.9.3` |
| `@element-plus/icons-vue` | `^2.3.1` |
| `pinia` | `^2.3.0` |
| `vue-router` | `^4.5.0` |

### Docker

| 配置项 | 值 |
| --- | --- |
| Docker | `28.3.0` |
| Docker Compose | `v2.38.1-desktop.1` |
| Compose 文件 | `docker-compose.yml` |
| 当前项目名 | `zhongzhuan-image2-tool` |

## 常用命令

### 启动 MySQL 和 Redis

```powershell
docker compose up -d mysql redis
```

### 查看容器状态

```powershell
docker compose ps
```

### 启动后端

```powershell
cd backend
$env:GOPROXY="https://goproxy.cn,direct"
go run .
```

### 检查后端

```powershell
cd backend
go test ./...
go build ./...
```

### 启动前端

```powershell
cd frontend
npm run dev
```

### 构建前端

```powershell
cd frontend
npm run build
```

## 安全提醒

- `.env.example` 可以提交到仓库，真实 `.env` 不应提交。
- 生产环境必须修改 `JWT_SECRET`，不能使用 `change-this-secret-before-deploy`。
- 生产环境必须修改 MySQL root 密码、应用账号密码和默认后台密码。
- Redis 如果暴露到公网或共享网络，必须设置密码并限制网络访问。
- 当前默认账号仅用于本地开发，部署前应替换或禁用。
