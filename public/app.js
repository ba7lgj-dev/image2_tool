const form = document.querySelector("#generate-form");
const apiKeyInput = document.querySelector("#api-key");
const rememberKeyInput = document.querySelector("#remember-key");
const promptInput = document.querySelector("#prompt");
const submitButton = document.querySelector("#submit-button");
const cancelQueuedButton = document.querySelector("#cancel-queued-button");
const progressArea = document.querySelector("#progress-area");
const elapsedOutput = document.querySelector("#elapsed");
const message = document.querySelector("#message");
const statusPill = document.querySelector("#status-pill");
const resultImage = document.querySelector("#result-image");
const imageStage = document.querySelector("#image-stage");
const saveList = document.querySelector("#save-list");
const latestResponsePath = document.querySelector("#latest-response-path");
const latestImagePath = document.querySelector("#latest-image-path");
const historyPath = document.querySelector("#history-path");
const queueList = document.querySelector("#queue-list");
const queueEmpty = document.querySelector("#queue-empty");
const queueStats = document.querySelector("#queue-stats");

const storageKey = "sub2-image-demo-api-key";
const model = "gpt-image-2";
const responseFormat = "b64_json";
let queue = [];
let activeTask = null;
let timer = null;
let taskIdCounter = 0;

const statusLabels = {
  queued: "等待中",
  running: "运行中",
  success: "成功",
  failed: "失败",
  canceled: "已取消"
};

const savedKey = localStorage.getItem(storageKey);
if (savedKey) {
  apiKeyInput.value = savedKey;
  rememberKeyInput.checked = true;
}

function setStatus(label, state) {
  statusPill.textContent = label;
  statusPill.classList.remove("is-loading", "is-success", "is-error");
  if (state) {
    statusPill.classList.add(`is-${state}`);
  }
}

function setMessage(text, state) {
  message.textContent = text || "";
  message.classList.remove("is-success", "is-error");
  if (state) {
    message.classList.add(`is-${state}`);
  }
}

function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms < 0) {
    return "0s";
  }

  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return minutes > 0 ? `${minutes}m ${rest}s` : `${rest}s`;
}

function startTimer() {
  stopTimer();
  progressArea.hidden = false;
  updateElapsed();
  timer = setInterval(() => {
    updateElapsed();
    renderQueue();
  }, 500);
}

function updateElapsed() {
  if (!activeTask?.startedAt) {
    elapsedOutput.textContent = "0s";
    return;
  }

  elapsedOutput.textContent = formatDuration(Date.now() - activeTask.startedAt);
}

function stopTimer() {
  clearInterval(timer);
  timer = null;
  progressArea.hidden = true;
}

function getImageSrc(base64) {
  if (!base64) {
    return "";
  }

  if (base64.startsWith("/9j/")) return `data:image/jpeg;base64,${base64}`;
  if (base64.startsWith("R0lGOD")) return `data:image/gif;base64,${base64}`;
  if (base64.startsWith("UklGR")) return `data:image/webp;base64,${base64}`;
  return `data:image/png;base64,${base64}`;
}

function renderSavedFiles(savedFiles) {
  if (!savedFiles) {
    saveList.hidden = true;
    return;
  }

  latestResponsePath.textContent = savedFiles.latestResponse || "-";
  latestImagePath.textContent =
    savedFiles.latestImage || "响应中没有可解码的 base64 图片";
  historyPath.textContent = [savedFiles.historyResponse, savedFiles.historyImage]
    .filter(Boolean)
    .join(" | ");
  saveList.hidden = false;
}

function summarizeError(data) {
  if (!data) {
    return "请求失败，请检查本地服务是否正常运行。";
  }

  if (data.error && data.details) {
    return `${data.error} ${JSON.stringify(data.details).slice(0, 600)}`;
  }

  if (data.error) {
    return data.error;
  }

  return JSON.stringify(data).slice(0, 600);
}

function createTask(prompt, apiKey) {
  taskIdCounter += 1;
  return {
    id: `task-${Date.now()}-${taskIdCounter}`,
    apiKey,
    prompt,
    status: "queued",
    createdAt: Date.now(),
    startedAt: null,
    finishedAt: null,
    savedFiles: null,
    imageBase64: null,
    error: ""
  };
}

function countByStatus(status) {
  return queue.filter((task) => task.status === status).length;
}

function updateGlobalStatus() {
  const running = countByStatus("running");
  const queued = countByStatus("queued");
  const success = countByStatus("success");
  const failed = countByStatus("failed");

  queueStats.textContent = `运行 ${running} · 等待 ${queued} · 成功 ${success} · 失败 ${failed}`;
  cancelQueuedButton.disabled = queued === 0;

  if (running > 0) {
    setStatus(`运行 ${running} · 等待 ${queued}`, "loading");
    return;
  }

  if (queued > 0) {
    setStatus(`等待 ${queued}`, "loading");
    return;
  }

  if (failed > 0) {
    setStatus("队列完成", "error");
    return;
  }

  if (success > 0) {
    setStatus("队列完成", "success");
    return;
  }

  setStatus("空闲");
}

function taskDurationText(task) {
  if (task.status === "queued") {
    return `已等待 ${formatDuration(Date.now() - task.createdAt)}`;
  }

  if (task.status === "running") {
    return `已运行 ${formatDuration(Date.now() - task.startedAt)}`;
  }

  if (task.startedAt && task.finishedAt) {
    return `耗时 ${formatDuration(task.finishedAt - task.startedAt)}`;
  }

  return "";
}

function createTaskActions(task, index) {
  const actions = document.createElement("div");
  actions.className = "task-actions";

  if (task.status === "queued") {
    const upButton = document.createElement("button");
    upButton.type = "button";
    upButton.textContent = "上移";
    upButton.disabled = index === 0 || queue[index - 1]?.status !== "queued";
    upButton.addEventListener("click", () => moveQueuedTask(task.id, -1));

    const downButton = document.createElement("button");
    downButton.type = "button";
    downButton.textContent = "下移";
    downButton.disabled =
      index === queue.length - 1 || queue[index + 1]?.status !== "queued";
    downButton.addEventListener("click", () => moveQueuedTask(task.id, 1));

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "取消";
    cancelButton.addEventListener("click", () => cancelQueuedTask(task.id));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "删除";
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    actions.append(upButton, downButton, cancelButton, deleteButton);
  } else if (task.status === "canceled") {
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "删除";
    deleteButton.addEventListener("click", () => deleteTask(task.id));
    actions.append(deleteButton);
  }

  return actions;
}

function renderQueue() {
  queueList.innerHTML = "";

  if (queue.length === 0) {
    queueList.append(queueEmpty);
    queueEmpty.hidden = false;
  } else {
    queueEmpty.hidden = true;
    for (const [index, task] of queue.entries()) {
      const item = document.createElement("article");
      item.className = `queue-item is-${task.status}`;

      const titleRow = document.createElement("div");
      titleRow.className = "task-title-row";

      const badge = document.createElement("span");
      badge.className = `task-badge is-${task.status}`;
      badge.textContent = statusLabels[task.status];

      const duration = document.createElement("span");
      duration.className = "task-duration";
      duration.textContent = taskDurationText(task);

      titleRow.append(badge, duration);

      const prompt = document.createElement("p");
      prompt.className = "task-prompt";
      prompt.textContent = task.prompt;

      const details = document.createElement("p");
      details.className = "task-details";

      if (task.error) {
        details.textContent = task.error;
      } else if (task.savedFiles?.historyImage) {
        details.textContent = task.savedFiles.historyImage;
      } else if (task.savedFiles?.historyResponse) {
        details.textContent = task.savedFiles.historyResponse;
      } else if (task.status === "queued") {
        details.textContent = "等待前面的任务完成。";
      } else if (task.status === "running") {
        details.textContent = "正在请求图片接口，请保持页面打开。";
      } else if (task.status === "canceled") {
        details.textContent = "任务未开始，已取消。";
      }

      item.append(titleRow, prompt, details, createTaskActions(task, index));
      queueList.append(item);
    }
  }

  updateGlobalStatus();
}

function saveApiKey(apiKey) {
  if (rememberKeyInput.checked) {
    localStorage.setItem(storageKey, apiKey);
  } else {
    localStorage.removeItem(storageKey);
  }
}

function findNextQueuedTask() {
  return queue.find((task) => task.status === "queued");
}

async function processQueue() {
  if (activeTask) {
    return;
  }

  const task = findNextQueuedTask();
  if (!task) {
    stopTimer();
    renderQueue();
    return;
  }

  activeTask = task;
  task.status = "running";
  task.startedAt = Date.now();
  task.error = "";
  startTimer();
  setMessage("正在执行队列中的下一个任务。");
  renderQueue();

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        apiKey: task.apiKey,
        prompt: task.prompt,
        model,
        response_format: responseFormat
      })
    });

    const data = await response.json().catch(() => null);
    task.finishedAt = Date.now();

    if (!response.ok) {
      task.status = "failed";
      task.error = summarizeError(data);
      setMessage(task.error, "error");
      return;
    }

    task.savedFiles = data.savedFiles || null;
    task.imageBase64 = data.imageBase64 || "";

    if (task.imageBase64) {
      resultImage.src = getImageSrc(task.imageBase64);
      resultImage.hidden = false;
      imageStage.querySelector(".empty-state").hidden = true;
      renderSavedFiles(task.savedFiles);
      task.status = "success";
      setMessage("任务成功，响应和图片已经保存到 data 目录。", "success");
      return;
    }

    task.status = "failed";
    task.error = "请求成功，但响应里没有找到 b64_json 图片字段。原始响应已保存。";
    renderSavedFiles(task.savedFiles);
    setMessage(task.error, "error");
  } catch (error) {
    task.finishedAt = Date.now();
    task.status = "failed";
    task.error = error?.message || "请求失败。";
    setMessage(task.error, "error");
  } finally {
    activeTask = null;
    stopTimer();
    renderQueue();
    processQueue();
  }
}

function cancelQueuedTask(id) {
  const task = queue.find((item) => item.id === id);
  if (!task || task.status !== "queued") {
    return;
  }

  task.status = "canceled";
  task.finishedAt = Date.now();
  setMessage("已取消一个未开始任务。");
  renderQueue();
}

function cancelAllQueuedTasks() {
  const queuedTasks = queue.filter((task) => task.status === "queued");
  for (const task of queuedTasks) {
    task.status = "canceled";
    task.finishedAt = Date.now();
  }

  setMessage(
    queuedTasks.length
      ? `已中断 ${queuedTasks.length} 个未开始任务，当前运行任务不受影响。`
      : "当前没有等待中的任务。"
  );
  renderQueue();
}

function deleteTask(id) {
  const task = queue.find((item) => item.id === id);
  if (!task || (task.status !== "queued" && task.status !== "canceled")) {
    return;
  }

  queue = queue.filter((item) => item.id !== id);
  setMessage("任务已删除。");
  renderQueue();
}

function moveQueuedTask(id, direction) {
  const index = queue.findIndex((task) => task.id === id);
  const targetIndex = index + direction;

  if (
    index < 0 ||
    targetIndex < 0 ||
    targetIndex >= queue.length ||
    queue[index].status !== "queued" ||
    queue[targetIndex].status !== "queued"
  ) {
    return;
  }

  const [task] = queue.splice(index, 1);
  queue.splice(targetIndex, 0, task);
  renderQueue();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const apiKey = apiKeyInput.value.trim();
  const prompt = promptInput.value.trim();

  if (!apiKey) {
    setStatus("缺少 Key", "error");
    setMessage("请先填写 API Key。", "error");
    apiKeyInput.focus();
    return;
  }

  if (!prompt) {
    setMessage("请先填写 Prompt。", "error");
    promptInput.focus();
    return;
  }

  saveApiKey(apiKey);
  queue.push(createTask(prompt, apiKey));
  submitButton.textContent = "继续加入队列";
  setMessage("任务已加入队列。");
  renderQueue();
  processQueue();
});

cancelQueuedButton.addEventListener("click", cancelAllQueuedTasks);

renderQueue();
