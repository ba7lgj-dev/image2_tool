import { apiRequest } from "./client";

export function getCaptcha() {
  return apiRequest("/api/captcha");
}
