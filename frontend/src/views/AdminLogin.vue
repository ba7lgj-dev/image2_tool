<template>
  <main class="login-page">
    <section class="login-panel">
      <RouterLink class="back-link" to="/">返回用户页面</RouterLink>
      <div class="login-heading">
        <p>Admin</p>
        <h1>后台登录</h1>
      </div>

      <el-form
        ref="formRef"
        class="login-form"
        :model="form"
        :rules="rules"
        size="large"
        @submit.prevent="handleLogin"
      >
        <el-form-item prop="username">
          <el-input v-model.trim="form.username" placeholder="管理员账号" autocomplete="username">
            <template #prefix>
              <User />
            </template>
          </el-input>
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="管理员密码"
            autocomplete="current-password"
            show-password
          >
            <template #prefix>
              <Lock />
            </template>
          </el-input>
        </el-form-item>
        <el-form-item prop="captcha.captchaCode">
          <CaptchaInput ref="captchaRef" v-model="form.captcha" @submit="handleLogin" />
        </el-form-item>

        <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon :closable="false" />

        <el-button class="login-button" type="primary" native-type="submit" :loading="loading">
          登录
        </el-button>
      </el-form>
    </section>
  </main>
</template>

<script setup>
import { reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { Lock, User } from "@element-plus/icons-vue";

import CaptchaInput from "../components/CaptchaInput.vue";
import { useAuthStore } from "../stores/auth";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const formRef = ref(null);
const captchaRef = ref(null);
const loading = ref(false);
const errorMessage = ref("");
const form = reactive({
  username: "admin",
  password: "",
  captcha: {
    captchaId: "",
    captchaCode: ""
  }
});

const rules = {
  username: [{ required: true, message: "请输入管理员账号", trigger: "blur" }],
  password: [{ required: true, message: "请输入管理员密码", trigger: "blur" }],
  "captcha.captchaCode": [{ required: true, message: "请输入验证码", trigger: "blur" }]
};

async function handleLogin() {
  if (loading.value) {
    return;
  }

  errorMessage.value = "";
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) {
    return;
  }

  loading.value = true;
  try {
    await auth.login({
      username: form.username,
      password: form.password,
      captchaId: form.captcha.captchaId,
      captchaCode: form.captcha.captchaCode
    });
    ElMessage.success("登录成功");
    await router.replace(route.query.redirect || "/admin/dashboard");
  } catch (error) {
    errorMessage.value = error.message || "登录失败";
    await captchaRef.value?.refresh();
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background:
    linear-gradient(135deg, rgba(15, 118, 110, 0.14), transparent 34%),
    linear-gradient(315deg, rgba(183, 121, 31, 0.12), transparent 32%),
    var(--page-bg);
}

.login-panel {
  width: min(100%, 440px);
  display: grid;
  gap: 24px;
  padding: 28px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 20px 80px rgba(23, 32, 42, 0.12);
}

.back-link {
  justify-self: start;
  color: var(--primary-strong);
  font-weight: 700;
}

.login-heading {
  display: grid;
  gap: 8px;
}

.login-heading p {
  margin: 0;
  color: var(--primary);
  font-size: 0.8rem;
  font-weight: 800;
  letter-spacing: 0;
  text-transform: uppercase;
}

.login-heading h1 {
  margin: 0;
  font-size: 2rem;
  letter-spacing: 0;
}

.login-form {
  display: grid;
  gap: 4px;
}

.login-button {
  width: 100%;
  margin-top: 4px;
}
</style>
