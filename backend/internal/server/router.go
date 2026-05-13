package server

import (
	"context"
	"net/http"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"zhongzhuan-image2-tool/backend/internal/auth"
	"zhongzhuan-image2-tool/backend/internal/captcha"
	"zhongzhuan-image2-tool/backend/internal/config"
	"zhongzhuan-image2-tool/backend/internal/models"
)

type loginRequest struct {
	Username    string `json:"username" binding:"required"`
	Password    string `json:"password" binding:"required"`
	CaptchaID   string `json:"captchaId"`
	CaptchaCode string `json:"captchaCode"`
}

func NewRouter(cfg config.Config, db *gorm.DB, redisClient *redis.Client, captchaService *captcha.Service) *gin.Engine {
	router := gin.New()
	router.Use(gin.Logger(), gin.Recovery())
	router.Use(cors.New(cors.Config{
		AllowOrigins:     cfg.CORSOrigins,
		AllowMethods:     []string{"GET", "POST", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	router.GET("/api/captcha", func(c *gin.Context) {
		if redisClient == nil || redisClient.Ping(c.Request.Context()).Err() != nil {
			fail(c, http.StatusServiceUnavailable, "CAPTCHA_UNAVAILABLE", "验证码服务不可用")
			return
		}

		challenge, err := captchaService.Generate()
		if err != nil {
			fail(c, http.StatusServiceUnavailable, "CAPTCHA_UNAVAILABLE", "验证码服务不可用")
			return
		}

		ok(c, challenge)
	})

	api := router.Group("/api/admin")
	api.GET("/health", func(c *gin.Context) {
		databaseStatus := "ok"
		redisStatus := "ok"

		sqlDB, err := db.DB()
		if err != nil || sqlDB.Ping() != nil {
			databaseStatus = "error"
		}

		if redisClient == nil || redisClient.Ping(context.Background()).Err() != nil {
			redisStatus = "error"
		}

		ok(c, gin.H{
			"service":  "ok",
			"database": databaseStatus,
			"redis":    redisStatus,
		})
	})

	authGroup := api.Group("/auth")
	authGroup.POST("/login", handleLogin(cfg, db, redisClient, captchaService))
	authGroup.POST("/logout", func(c *gin.Context) {
		clearAdminCookie(c, cfg)
		ok(c, gin.H{"loggedOut": true})
	})
	authGroup.GET("/me", requireAdmin(cfg, db), func(c *gin.Context) {
		admin, exists := currentAdmin(c)
		if !exists {
			fail(c, http.StatusUnauthorized, "UNAUTHORIZED", "请先登录后台")
			return
		}
		ok(c, adminDTO(admin))
	})

	return router
}

func handleLogin(cfg config.Config, db *gorm.DB, redisClient *redis.Client, captchaService *captcha.Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req loginRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			fail(c, http.StatusBadRequest, "INVALID_REQUEST", "请输入管理员账号、密码和验证码")
			return
		}

		if redisClient == nil || redisClient.Ping(c.Request.Context()).Err() != nil {
			fail(c, http.StatusServiceUnavailable, "CAPTCHA_UNAVAILABLE", "验证码服务不可用")
			return
		}

		if !captchaService.Verify(req.CaptchaID, req.CaptchaCode) {
			fail(c, http.StatusBadRequest, "INVALID_CAPTCHA", "验证码错误或已过期")
			return
		}

		var admin models.AdminUser
		err := db.First(&admin, "username = ?", req.Username).Error
		if err != nil {
			fail(c, http.StatusUnauthorized, "INVALID_CREDENTIALS", "账号或密码不正确")
			return
		}
		if admin.Status != models.AdminStatusActive {
			fail(c, http.StatusForbidden, "ADMIN_DISABLED", "管理员账号已停用")
			return
		}

		if err := bcrypt.CompareHashAndPassword([]byte(admin.PasswordHash), []byte(req.Password)); err != nil {
			fail(c, http.StatusUnauthorized, "INVALID_CREDENTIALS", "账号或密码不正确")
			return
		}

		token, expiresAt, err := auth.CreateToken(cfg, admin)
		if err != nil {
			fail(c, http.StatusInternalServerError, "TOKEN_CREATE_FAILED", "登录状态创建失败")
			return
		}

		now := time.Now()
		_ = db.Model(&admin).Update("last_login_at", &now).Error
		admin.LastLoginAt = &now

		setAdminCookie(c, cfg, token)
		ok(c, gin.H{
			"admin":     adminDTO(admin),
			"expiresAt": expiresAt,
		})
	}
}

func adminDTO(admin models.AdminUser) gin.H {
	return gin.H{
		"id":          admin.ID,
		"username":    admin.Username,
		"status":      admin.Status,
		"lastLoginAt": admin.LastLoginAt,
		"createdAt":   admin.CreatedAt,
		"updatedAt":   admin.UpdatedAt,
	}
}
