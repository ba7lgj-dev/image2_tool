package captcha

import (
	"fmt"
	"time"

	base64Captcha "github.com/mojocn/base64Captcha"
	"github.com/redis/go-redis/v9"

	"zhongzhuan-image2-tool/backend/internal/config"
)

type Service struct {
	captcha  *base64Captcha.Captcha
	expires  time.Duration
	store    *RedisStore
	isActive bool
}

type Challenge struct {
	ID          string `json:"captchaId"`
	ImageBase64 string `json:"imageBase64"`
	ExpiresIn   int    `json:"expiresIn"`
}

func NewService(cfg config.Config, redisClient *redis.Client) *Service {
	expires := time.Duration(cfg.CaptchaTTLSeconds) * time.Second
	store := NewRedisStore(redisClient, expires)
	driver := base64Captcha.NewDriverString(
		cfg.CaptchaHeight,
		cfg.CaptchaWidth,
		20,
		base64Captcha.OptionShowHollowLine|base64Captcha.OptionShowSlimeLine,
		4,
		"23456789ABCDEFGHJKLMNPQRSTUVWXYZ",
		nil,
		nil,
		[]string{},
	)

	return &Service{
		captcha:  base64Captcha.NewCaptcha(driver, store),
		expires:  expires,
		store:    store,
		isActive: true,
	}
}

func (s *Service) Generate() (Challenge, error) {
	if s == nil || !s.isActive {
		return Challenge{}, fmt.Errorf("captcha service unavailable")
	}

	id, image, _, err := s.captcha.Generate()
	if err != nil {
		return Challenge{}, err
	}

	return Challenge{
		ID:          id,
		ImageBase64: image,
		ExpiresIn:   int(s.expires.Seconds()),
	}, nil
}

func (s *Service) Verify(id string, answer string) bool {
	if s == nil || !s.isActive {
		return false
	}
	return s.store.Verify(id, answer, true)
}
