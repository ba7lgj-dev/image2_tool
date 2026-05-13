# 图片生成 Demo

本项目是一个本地 Web demo，用来填写 API Key、把图片生成任务加入队列、预览返回的 base64 图片，并把响应保存到本地 `data` 目录。

## 启动

```bash
npm start
```

启动后打开：

```text
http://localhost:3000
```

如果 3000 端口被占用，服务会自动尝试后面的端口，并在终端输出实际地址。

## 保存结果

请求成功后会保存：

- `data/latest-request.json`：最近一次请求参数，不包含 API Key
- `data/latest-response.json`：最近一次接口原始响应
- `data/latest-image.png`：最近一次图片
- `data/<timestamp>-request.json`、`data/<timestamp>-response.json`、`data/<timestamp>-image.png`：历史记录

API Key 不会写入项目文件。页面上的“只在当前浏览器保存 API Key”只会写入浏览器本地存储。

## 队列行为

- 点击“加入队列”会新增一个任务，当前请求还没完成时也可以继续添加。
- 队列串行执行，一次只请求一个任务。
- “中断未开始队列”只取消还没开始的任务，不会中断当前正在等待响应的任务。
- 等待中的任务可以上移、下移、取消或删除。
- 页面不显示 `model` 和 `response_format`，服务端固定使用 `gpt-image-2` 和 `b64_json`。
- 移动端采用工具优先布局：先显示输入和队列，再显示最新图片预览。
