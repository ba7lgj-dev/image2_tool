package main

import (
	"context"
	"log"

	"github.com/gin-gonic/gin"

	"zhongzhuan-image2-tool/backend/internal/cache"
	"zhongzhuan-image2-tool/backend/internal/captcha"
	"zhongzhuan-image2-tool/backend/internal/config"
	"zhongzhuan-image2-tool/backend/internal/database"
	"zhongzhuan-image2-tool/backend/internal/server"
)

func main() {
	cfg := config.Load()
	if cfg.AppEnv == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	db, err := database.Open(cfg)
	if err != nil {
		log.Fatalf("open database: %v", err)
	}

	if err := database.Migrate(db); err != nil {
		log.Fatalf("migrate database: %v", err)
	}

	if err := database.SeedDefaultAdmin(db, cfg); err != nil {
		log.Fatalf("seed default admin: %v", err)
	}

	redisClient, err := cache.OpenRedis(context.Background(), cfg)
	if err != nil {
		log.Printf("redis is unavailable at startup: %v", err)
	}
	defer redisClient.Close()

	captchaService := captcha.NewService(cfg, redisClient)
	router := server.NewRouter(cfg, db, redisClient, captchaService)
	log.Printf("admin API is running at http://localhost%s", cfg.HTTPAddr)
	if err := router.Run(cfg.HTTPAddr); err != nil {
		log.Fatalf("run server: %v", err)
	}
}
