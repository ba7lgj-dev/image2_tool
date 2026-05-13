package config

import (
	"log"
	"os"
	"strconv"
	"strings"

	"github.com/joho/godotenv"
)

type Config struct {
	AppEnv               string
	HTTPAddr             string
	MySQLDSN             string
	RedisAddr            string
	RedisPassword        string
	RedisDB              int
	JWTSecret            string
	JWTExpiresHours      int
	CaptchaTTLSeconds    int
	CaptchaWidth         int
	CaptchaHeight        int
	DefaultAdminUsername string
	DefaultAdminPassword string
	CORSOrigins          []string
	CookieSecure         bool
}

func Load() Config {
	_ = godotenv.Load(".env", "../.env")

	cfg := Config{
		AppEnv:               getEnv("APP_ENV", "local"),
		HTTPAddr:             getEnv("HTTP_ADDR", ":8080"),
		MySQLDSN:             getEnv("MYSQL_DSN", "image2_app:image2_app_password@tcp(127.0.0.1:3306)/image2_tool?charset=utf8mb4&parseTime=True&loc=Local"),
		RedisAddr:            getEnv("REDIS_ADDR", "127.0.0.1:6379"),
		RedisPassword:        getEnv("REDIS_PASSWORD", ""),
		RedisDB:              getEnvIntAllowZero("REDIS_DB", 0),
		JWTSecret:            getEnv("JWT_SECRET", "change-this-secret-before-deploy"),
		JWTExpiresHours:      getEnvInt("JWT_EXPIRES_HOURS", 24),
		CaptchaTTLSeconds:    getEnvInt("CAPTCHA_TTL_SECONDS", 120),
		CaptchaWidth:         getEnvInt("CAPTCHA_WIDTH", 120),
		CaptchaHeight:        getEnvInt("CAPTCHA_HEIGHT", 40),
		DefaultAdminUsername: getEnv("DEFAULT_ADMIN_USERNAME", "admin"),
		DefaultAdminPassword: getEnv("DEFAULT_ADMIN_PASSWORD", "admin123456"),
		CORSOrigins:          splitCSV(getEnv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")),
	}
	cfg.CookieSecure = cfg.AppEnv == "production"

	if cfg.AppEnv == "production" && cfg.JWTSecret == "change-this-secret-before-deploy" {
		log.Fatal("JWT_SECRET must be changed in production")
	}

	return cfg
}

func getEnv(key string, fallback string) string {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback
	}
	return value
}

func getEnvInt(key string, fallback int) int {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback
	}

	value, err := strconv.Atoi(raw)
	if err != nil || value <= 0 {
		return fallback
	}
	return value
}

func getEnvIntAllowZero(key string, fallback int) int {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback
	}

	value, err := strconv.Atoi(raw)
	if err != nil || value < 0 {
		return fallback
	}
	return value
}

func splitCSV(raw string) []string {
	parts := strings.Split(raw, ",")
	values := make([]string, 0, len(parts))
	for _, part := range parts {
		value := strings.TrimSpace(part)
		if value != "" {
			values = append(values, value)
		}
	}
	return values
}
