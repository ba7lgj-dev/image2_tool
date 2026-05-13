# 项目启动说明（Windows cmd）

本文档使用 Windows `cmd` 命令启动新版 Go + Vue3 + MySQL + Redis 管理系统。

## 访问地址

```text
用户页面：http://127.0.0.1:5173/
后台登录：http://127.0.0.1:5173/admin/login
后端接口：http://127.0.0.1:8080
```

默认后台账号：

```text
账号：admin
密码：admin123456
```

后台登录需要输入图形验证码。

## 第一次启动前

如果还没有 `.env` 文件，先执行：

```bat
cd /d C:\Project\zhongzhuan-image2-tool
copy .env.example .env
```

如果已经有 `.env`，不用重复复制。

## 一次性启动

打开 `cmd`，依次执行下面三段命令。

### 1. 启动 MySQL 和 Redis

```bat
cd /d C:\Project\zhongzhuan-image2-tool
docker compose up -d mysql redis
```

查看容器状态：

```bat
docker compose ps
```

正常情况下应看到：

```text
image2-tool-mysql   healthy
image2-tool-redis   healthy
```

### 2. 启动 Go 后端

```bat
start "image2-backend" cmd /k "cd /d C:\Project\zhongzhuan-image2-tool\backend && set GOPROXY=https://goproxy.cn,direct&& go run ."
```

后端正常启动后会监听：

```text
http://127.0.0.1:8080
```

### 3. 启动 Vue 前端

```bat
start "image2-frontend" cmd /k "cd /d C:\Project\zhongzhuan-image2-tool\frontend && npm run dev -- --host 127.0.0.1"
```

前端正常启动后会监听：

```text
http://127.0.0.1:5173
```

### 4. 打开后台

```bat
start http://127.0.0.1:5173/admin/login
```

## 健康检查

在浏览器打开：

```text
http://127.0.0.1:5173/api/admin/health
```

正常返回应包含：

```json
{
  "ok": true,
  "data": {
    "database": "ok",
    "redis": "ok",
    "service": "ok"
  }
}
```

验证码接口：

```text
http://127.0.0.1:5173/api/captcha
```

正常会返回 `captchaId`、`imageBase64` 和 `expiresIn`。

## 停止项目

关闭后端和前端：

```bat
taskkill /FI "WINDOWTITLE eq image2-backend*" /T /F
taskkill /FI "WINDOWTITLE eq image2-frontend*" /T /F
```

停止 MySQL 和 Redis：

```bat
cd /d C:\Project\zhongzhuan-image2-tool
docker compose stop mysql redis
```

如果想彻底删除容器但保留数据卷：

```bat
docker compose down
```

## 常见问题

### Docker 命令不可用

先启动 Docker Desktop，然后重新打开 `cmd`。

### 端口被占用

当前项目使用：

```text
3306  MySQL
6379  Redis
8080  Go 后端
5173  Vue 前端
```

如果这些端口被其他程序占用，需要先停止占用程序，或者修改项目配置。

### 前端能打开但登录失败

先检查后端和缓存状态：

```bat
curl http://127.0.0.1:5173/api/admin/health
```

如果 `redis` 不是 `ok`，验证码无法正常验证。
