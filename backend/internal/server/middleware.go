package server

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"zhongzhuan-image2-tool/backend/internal/auth"
	"zhongzhuan-image2-tool/backend/internal/config"
	"zhongzhuan-image2-tool/backend/internal/models"
)

const adminContextKey = "adminUser"

func requireAdmin(cfg config.Config, db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		rawToken, err := c.Cookie("admin_token")
		if err != nil || rawToken == "" {
			fail(c, http.StatusUnauthorized, "UNAUTHORIZED", "请先登录后台")
			c.Abort()
			return
		}

		claims, err := auth.ParseToken(cfg, rawToken)
		if err != nil {
			clearAdminCookie(c, cfg)
			fail(c, http.StatusUnauthorized, "UNAUTHORIZED", "登录状态已失效")
			c.Abort()
			return
		}

		var admin models.AdminUser
		err = db.First(&admin, "id = ? AND status = ?", claims.AdminID, models.AdminStatusActive).Error
		if err != nil {
			clearAdminCookie(c, cfg)
			fail(c, http.StatusUnauthorized, "UNAUTHORIZED", "管理员不存在或已停用")
			c.Abort()
			return
		}

		c.Set(adminContextKey, admin)
		c.Next()
	}
}

func currentAdmin(c *gin.Context) (models.AdminUser, bool) {
	value, exists := c.Get(adminContextKey)
	if !exists {
		return models.AdminUser{}, false
	}

	admin, ok := value.(models.AdminUser)
	return admin, ok
}

func setAdminCookie(c *gin.Context, cfg config.Config, token string) {
	maxAge := cfg.JWTExpiresHours * 3600
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie("admin_token", token, maxAge, "/", "", cfg.CookieSecure, true)
}

func clearAdminCookie(c *gin.Context, cfg config.Config) {
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie("admin_token", "", -1, "/", "", cfg.CookieSecure, true)
}
