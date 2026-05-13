import { createRouter, createWebHistory } from "vue-router";

import AdminLayout from "../layouts/AdminLayout.vue";
import { useAuthStore } from "../stores/auth";
import AdminDashboard from "../views/AdminDashboard.vue";
import AdminLogin from "../views/AdminLogin.vue";
import PublicHome from "../views/PublicHome.vue";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      name: "public-home",
      component: PublicHome
    },
    {
      path: "/admin/login",
      name: "admin-login",
      component: AdminLogin
    },
    {
      path: "/admin",
      component: AdminLayout,
      meta: { requiresAuth: true },
      redirect: "/admin/dashboard",
      children: [
        {
          path: "dashboard",
          name: "admin-dashboard",
          component: AdminDashboard
        }
      ]
    }
  ]
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();

  if (to.meta.requiresAuth) {
    const admin = await auth.fetchMe();
    if (!admin) {
      return {
        path: "/admin/login",
        query: { redirect: to.fullPath }
      };
    }
  }

  if (to.name === "admin-login") {
    const admin = await auth.fetchMe();
    if (admin) {
      return to.query.redirect || "/admin/dashboard";
    }
  }

  return true;
});

export default router;
