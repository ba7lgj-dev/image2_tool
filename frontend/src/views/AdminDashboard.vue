<template>
  <section class="dashboard">
    <div class="dashboard-heading">
      <div>
        <h2 class="section-title">工作台</h2>
        <p class="muted">基础管理系统已就绪。</p>
      </div>
      <el-tag type="success" effect="light">已登录</el-tag>
    </div>

    <div class="metric-grid">
      <article class="metric-card">
        <h3>后端服务</h3>
        <div class="metric-line">
          <span class="status-dot" :class="{ 'is-error': health.service !== 'ok' }"></span>
          <strong>{{ health.service }}</strong>
        </div>
        <p class="muted">{{ healthText }}</p>
      </article>
      <article class="metric-card">
        <h3>数据库</h3>
        <div class="metric-line">
          <span class="status-dot" :class="{ 'is-error': health.database !== 'ok' }"></span>
          <strong>{{ health.database }}</strong>
        </div>
        <p class="muted">MySQL 连接状态</p>
      </article>
      <article class="metric-card">
        <h3>Redis</h3>
        <div class="metric-line">
          <span class="status-dot" :class="{ 'is-error': health.redis !== 'ok' }"></span>
          <strong>{{ health.redis }}</strong>
        </div>
        <p class="muted">验证码缓存状态</p>
      </article>
      <article class="metric-card">
        <h3>当前管理员</h3>
        <strong>{{ auth.admin?.username }}</strong>
        <p class="muted">状态：{{ auth.admin?.status }}</p>
      </article>
    </div>

    <el-descriptions class="admin-info" title="登录信息" :column="1" border>
      <el-descriptions-item label="管理员 ID">{{ auth.admin?.id }}</el-descriptions-item>
      <el-descriptions-item label="账号">{{ auth.admin?.username }}</el-descriptions-item>
      <el-descriptions-item label="最近登录">{{ formatDate(auth.admin?.lastLoginAt) }}</el-descriptions-item>
      <el-descriptions-item label="创建时间">{{ formatDate(auth.admin?.createdAt) }}</el-descriptions-item>
    </el-descriptions>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive } from "vue";

import { getAdminHealth } from "../api/auth";
import { useAuthStore } from "../stores/auth";

const auth = useAuthStore();
const health = reactive({
  service: "checking",
  database: "checking",
  redis: "checking"
});

const healthText = computed(() => (health.service === "ok" ? "API 正常响应" : "正在检查"));

onMounted(async () => {
  try {
    const data = await getAdminHealth();
    health.service = data.service || "ok";
    health.database = data.database || "ok";
    health.redis = data.redis || "ok";
  } catch {
    health.service = "error";
    health.database = "error";
    health.redis = "error";
  }
});

function formatDate(value) {
  if (!value) {
    return "-";
  }
  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}
</script>

<style scoped>
.dashboard {
  display: grid;
  gap: 20px;
}

.dashboard-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.dashboard-heading p {
  margin: 8px 0 0;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.metric-line {
  display: flex;
  align-items: center;
  gap: 10px;
}

.status-dot.is-error {
  background: var(--danger);
}

.metric-card p {
  margin: 10px 0 0;
}

.admin-info {
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #ffffff;
}

@media (max-width: 1120px) {
  .metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .metric-grid {
    grid-template-columns: 1fr;
  }
}
</style>
