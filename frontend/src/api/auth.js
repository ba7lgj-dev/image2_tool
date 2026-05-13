import { apiRequest } from "./client";

export function loginAdmin(credentials) {
  return apiRequest("/api/admin/auth/login", {
    method: "POST",
    body: credentials
  });
}

export function logoutAdmin() {
  return apiRequest("/api/admin/auth/logout", {
    method: "POST"
  });
}

export function getCurrentAdmin() {
  return apiRequest("/api/admin/auth/me");
}

export function getAdminHealth() {
  return apiRequest("/api/admin/health");
}
