<template>
  <main class="public-page">
    <header class="public-nav page-shell">
      <RouterLink class="brand" to="/">
        <span class="brand-mark">图</span>
        <span>图片生成工具</span>
      </RouterLink>
      <RouterLink class="admin-link" to="/admin">后台管理</RouterLink>
    </header>

    <section class="public-main page-shell">
      <div class="intro">
        <p class="eyebrow">Image queue</p>
        <h1>图片生成入口</h1>
        <p class="muted">
          当前版本正在搭建基础管理能力，业务提交入口会在后续阶段开放。
        </p>
      </div>

      <div class="entry-panel">
        <div class="entry-header">
          <div>
            <p class="panel-label">Prompt</p>
            <h2>生成请求</h2>
          </div>
          <span class="state-pill">准备中</span>
        </div>
        <el-input
          model-value=""
          type="textarea"
          :rows="7"
          resize="none"
          placeholder="稍后可在这里提交图片生成提示词"
          disabled
        />
        <div class="entry-actions">
          <el-button type="primary" disabled>提交</el-button>
          <el-button disabled>查看结果</el-button>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.public-page {
  min-height: 100vh;
  background:
    linear-gradient(135deg, rgba(15, 118, 110, 0.12), transparent 34%),
    linear-gradient(315deg, rgba(183, 121, 31, 0.1), transparent 30%),
    var(--page-bg);
}

.public-nav {
  min-height: 72px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-weight: 800;
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: var(--primary);
  color: #fff;
}

.admin-link {
  padding: 8px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.72);
  color: var(--primary-strong);
  font-weight: 700;
}

.public-main {
  min-height: calc(100vh - 72px);
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(360px, 1.1fr);
  gap: 36px;
  align-items: center;
  padding: 44px 0 80px;
}

.intro {
  display: grid;
  gap: 18px;
  align-content: center;
}

.eyebrow,
.panel-label {
  margin: 0;
  color: var(--primary);
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0;
  text-transform: uppercase;
}

h1,
h2 {
  margin: 0;
  letter-spacing: 0;
}

h1 {
  font-size: clamp(2.4rem, 7vw, 4.9rem);
  line-height: 1.02;
}

h2 {
  font-size: 1.2rem;
}

.intro p:last-child {
  max-width: 560px;
  margin: 0;
  font-size: 1.05rem;
  line-height: 1.7;
}

.entry-panel {
  display: grid;
  gap: 18px;
  padding: 24px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.88);
  box-shadow: 0 18px 60px rgba(23, 32, 42, 0.08);
}

.entry-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.state-pill {
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--primary-soft);
  color: var(--primary-strong);
  font-size: 0.86rem;
  font-weight: 800;
}

.entry-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

@media (max-width: 860px) {
  .public-main {
    grid-template-columns: 1fr;
    align-items: start;
    padding-top: 24px;
  }
}

@media (max-width: 520px) {
  .public-nav {
    min-height: 64px;
  }

  .public-main {
    min-height: auto;
    gap: 24px;
    padding-bottom: 32px;
  }

  .entry-panel {
    padding: 16px;
  }

  .entry-actions {
    display: grid;
  }
}
</style>
