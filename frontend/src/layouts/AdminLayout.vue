<template>
  <el-container class="admin-shell">
    <el-aside class="admin-aside" width="236px">
      <RouterLink class="admin-brand" to="/admin/dashboard">
        <span class="brand-mark">图</span>
        <span>管理后台</span>
      </RouterLink>
      <el-menu router :default-active="$route.path" class="admin-menu">
        <el-menu-item index="/admin/dashboard">
          <el-icon><DataBoard /></el-icon>
          <span>工作台</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="admin-header">
        <div>
          <p>基础系统</p>
          <h1>管理中心</h1>
        </div>
        <div class="header-actions">
          <span class="admin-user">{{ auth.admin?.username }}</span>
          <el-button :icon="SwitchButton" @click="handleLogout">退出登录</el-button>
        </div>
      </el-header>
      <el-main class="admin-main">
        <RouterView />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { DataBoard, SwitchButton } from "@element-plus/icons-vue";

import { useAuthStore } from "../stores/auth";

const router = useRouter();
const auth = useAuthStore();

async function handleLogout() {
  await auth.logout();
  ElMessage.success("已退出登录");
  await router.replace("/admin/login");
}
</script>

<style scoped>
.admin-shell {
  min-height: 100vh;
  background: var(--page-bg);
}

.admin-aside {
  border-right: 1px solid var(--line);
  background: #ffffff;
}

.admin-brand {
  min-height: 64px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 18px;
  border-bottom: 1px solid var(--line);
  font-weight: 800;
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--primary);
  color: #fff;
}

.admin-menu {
  border-right: 0;
  padding: 10px;
}

.admin-header {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border-bottom: 1px solid var(--line);
  background: #ffffff;
}

.admin-header p,
.admin-header h1 {
  margin: 0;
}

.admin-header p {
  color: var(--muted);
  font-size: 0.78rem;
  font-weight: 700;
}

.admin-header h1 {
  margin-top: 3px;
  font-size: 1.15rem;
  letter-spacing: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.admin-user {
  color: var(--muted);
  font-weight: 700;
}

.admin-main {
  padding: 22px;
}

@media (max-width: 760px) {
  .admin-shell {
    display: block;
  }

  .admin-aside {
    width: 100% !important;
    border-right: 0;
    border-bottom: 1px solid var(--line);
  }

  .admin-brand {
    min-height: 56px;
  }

  .admin-menu {
    display: flex;
    overflow-x: auto;
  }

  .admin-header {
    height: auto;
    display: grid;
    padding: 12px 16px;
  }

  .header-actions {
    justify-content: space-between;
  }

  .admin-main {
    padding: 16px;
  }
}
</style>
