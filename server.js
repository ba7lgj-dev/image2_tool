import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const publicDir = resolve(__dirname, "public");
const dataDir = resolve(__dirname, "data");
const apiUrl = "https://sub2.de5.net/v1/images/generations";
const defaultPort = Number(process.env.PORT || 3000);
const requestTimeoutMs = 10 * 60 * 1000;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml; charset=utf-8"
};

function sendJson(res, statusCode, body) {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload)
  });
  res.end(payload);
}

function sanitizeRequest(payload) {
  return {
    model: "gpt-image-2",
    prompt: payload.prompt || "a tiny red circle on a white background",
    response_format: "b64_json"
  };
}

function extractBase64Image(responseBody) {
  if (!responseBody || typeof responseBody !== "object") {
    return null;
  }

  if (typeof responseBody.b64_json === "string") {
    return responseBody.b64_json;
  }

  if (Array.isArray(responseBody.data)) {
    const imageItem = responseBody.data.find(
      (item) => item && typeof item.b64_json === "string"
    );
    return imageItem?.b64_json || null;
  }

  if (responseBody.output) {
    const stack = Array.isArray(responseBody.output)
      ? [...responseBody.output]
      : [responseBody.output];

    while (stack.length) {
      const item = stack.shift();
      if (!item || typeof item !== "object") {
        continue;
      }
      if (typeof item.b64_json === "string") {
        return item.b64_json;
      }
      if (Array.isArray(item.content)) {
        stack.push(...item.content);
      }
      if (Array.isArray(item.output)) {
        stack.push(...item.output);
      }
    }
  }

  return null;
}

function imageExtensionFromBase64(base64) {
  if (base64.startsWith("/9j/")) return "jpg";
  if (base64.startsWith("iVBORw0KGgo")) return "png";
  if (base64.startsWith("R0lGOD")) return "gif";
  if (base64.startsWith("UklGR")) return "webp";
  return "png";
}

async function saveGenerationFiles({ requestBody, responseBody, imageBase64 }) {
  await mkdir(dataDir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const latestRequestPath = join(dataDir, "latest-request.json");
  const latestResponsePath = join(dataDir, "latest-response.json");
  const historyRequestPath = join(dataDir, `${timestamp}-request.json`);
  const historyResponsePath = join(dataDir, `${timestamp}-response.json`);

  const safeRequest = {
    ...requestBody,
    savedAt: new Date().toISOString()
  };

  const savedFiles = {
    latestRequest: latestRequestPath,
    latestResponse: latestResponsePath,
    historyRequest: historyRequestPath,
    historyResponse: historyResponsePath,
    latestImage: null,
    historyImage: null
  };

  await writeFile(latestRequestPath, JSON.stringify(safeRequest, null, 2), "utf8");
  await writeFile(historyRequestPath, JSON.stringify(safeRequest, null, 2), "utf8");
  await writeFile(latestResponsePath, JSON.stringify(responseBody, null, 2), "utf8");
  await writeFile(historyResponsePath, JSON.stringify(responseBody, null, 2), "utf8");

  if (imageBase64) {
    const extension = imageExtensionFromBase64(imageBase64);
    const latestImagePath = join(dataDir, `latest-image.${extension}`);
    const historyImagePath = join(dataDir, `${timestamp}-image.${extension}`);
    const imageBuffer = Buffer.from(imageBase64, "base64");

    await writeFile(latestImagePath, imageBuffer);
    await writeFile(historyImagePath, imageBuffer);

    savedFiles.latestImage = latestImagePath;
    savedFiles.historyImage = historyImagePath;
  }

  return savedFiles;
}

async function readRequestJson(req) {
  const chunks = [];

  for await (const chunk of req) {
    chunks.push(chunk);
  }

  const rawBody = Buffer.concat(chunks).toString("utf8");
  if (!rawBody.trim()) {
    return {};
  }

  return JSON.parse(rawBody);
}

async function handleGenerate(req, res) {
  let payload;

  try {
    payload = await readRequestJson(req);
  } catch {
    sendJson(res, 400, { error: "请求体不是有效的 JSON。" });
    return;
  }

  const apiKey = typeof payload.apiKey === "string" ? payload.apiKey.trim() : "";
  if (!apiKey) {
    sendJson(res, 400, { error: "请先填写 API Key。" });
    return;
  }

  const requestBody = sanitizeRequest(payload);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);

  try {
    const apiResponse = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal
    });

    const responseText = await apiResponse.text();
    let responseBody;

    try {
      responseBody = responseText ? JSON.parse(responseText) : {};
    } catch {
      responseBody = { raw: responseText };
    }

    if (!apiResponse.ok) {
      sendJson(res, apiResponse.status, {
        error: "图片接口请求失败。",
        status: apiResponse.status,
        details: responseBody
      });
      return;
    }

    const imageBase64 = extractBase64Image(responseBody);
    const savedFiles = await saveGenerationFiles({
      requestBody,
      responseBody,
      imageBase64
    });

    sendJson(res, 200, {
      ok: true,
      imageBase64,
      hasImage: Boolean(imageBase64),
      savedFiles,
      response: responseBody
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      sendJson(res, 504, {
        error: "请求超时，已等待 10 分钟。可以稍后重试或缩短 prompt。"
      });
      return;
    }

    sendJson(res, 500, {
      error: "本地服务请求图片接口时出错。",
      details: error?.message || String(error)
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function serveStatic(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = decodeURIComponent(requestUrl.pathname);
  const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
  const filePath = resolve(publicDir, relativePath);

  if (filePath !== publicDir && !filePath.startsWith(publicDir + sep)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    const file = await readFile(filePath);
    const contentType = mimeTypes[extname(filePath)] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    res.end(file);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
}

const server = createServer(async (req, res) => {
  if (req.method === "POST" && req.url === "/api/generate") {
    await handleGenerate(req, res);
    return;
  }

  if (req.method === "GET" || req.method === "HEAD") {
    await serveStatic(req, res);
    return;
  }

  sendJson(res, 405, { error: "Method not allowed" });
});

function startServer(port) {
  server.once("error", (error) => {
    if (error.code === "EADDRINUSE" && port < defaultPort + 20) {
      startServer(port + 1);
      return;
    }

    console.error(error);
    process.exit(1);
  });

  server.listen(port, () => {
    console.log(`Image demo is running at http://localhost:${port}`);
  });
}

startServer(defaultPort);
