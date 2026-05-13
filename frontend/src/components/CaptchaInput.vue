<template>
  <div class="captcha-field">
    <el-input
      v-model.trim="code"
      class="captcha-code"
      placeholder="请输入验证码"
      maxlength="8"
      autocomplete="off"
      :disabled="loading"
      @keyup.enter="$emit('submit')"
    >
      <template #prefix>
        <Key />
      </template>
    </el-input>

    <button class="captcha-image-button" type="button" :disabled="loading" @click="refresh">
      <img v-if="imageBase64" :src="imageBase64" alt="验证码" />
      <span v-else>{{ loading ? "加载中" : "刷新" }}</span>
    </button>

    <el-button class="captcha-refresh" :icon="Refresh" :loading="loading" @click="refresh" />
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { Key, Refresh } from "@element-plus/icons-vue";

import { getCaptcha } from "../api/captcha";

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({
      captchaId: "",
      captchaCode: ""
    })
  }
});

const emit = defineEmits(["update:modelValue", "submit"]);

const loading = ref(false);
const imageBase64 = ref("");
const captchaId = ref(props.modelValue?.captchaId || "");
const code = ref(props.modelValue?.captchaCode || "");

watch(code, (value) => {
  emit("update:modelValue", {
    captchaId: captchaId.value,
    captchaCode: value
  });
});

async function refresh() {
  loading.value = true;
  try {
    const data = await getCaptcha();
    captchaId.value = data.captchaId;
    imageBase64.value = data.imageBase64;
    code.value = "";
    emit("update:modelValue", {
      captchaId: captchaId.value,
      captchaCode: ""
    });
  } catch (error) {
    imageBase64.value = "";
    captchaId.value = "";
    code.value = "";
    emit("update:modelValue", {
      captchaId: "",
      captchaCode: ""
    });
    ElMessage.error(error.message || "验证码加载失败");
  } finally {
    loading.value = false;
  }
}

onMounted(refresh);

defineExpose({
  refresh
});
</script>

<style scoped>
.captcha-field {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 120px 40px;
  gap: 10px;
  width: 100%;
}

.captcha-code {
  min-width: 0;
}

.captcha-image-button {
  width: 120px;
  height: 40px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #f8fafc;
  color: var(--muted);
  cursor: pointer;
  padding: 0;
}

.captcha-image-button:disabled {
  cursor: wait;
  opacity: 0.72;
}

.captcha-image-button img {
  width: 120px;
  height: 40px;
  display: block;
  object-fit: cover;
}

.captcha-refresh {
  width: 40px;
}

@media (max-width: 420px) {
  .captcha-field {
    grid-template-columns: minmax(0, 1fr) 112px;
  }

  .captcha-refresh {
    display: none;
  }

  .captcha-image-button,
  .captcha-image-button img {
    width: 112px;
  }
}
</style>
