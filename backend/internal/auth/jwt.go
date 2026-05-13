package auth

import (
	"errors"
	"time"

	"github.com/golang-jwt/jwt/v5"

	"zhongzhuan-image2-tool/backend/internal/config"
	"zhongzhuan-image2-tool/backend/internal/models"
)

type Claims struct {
	AdminID  uint64 `json:"adminId"`
	Username string `json:"username"`
	jwt.RegisteredClaims
}

func CreateToken(cfg config.Config, admin models.AdminUser) (string, time.Time, error) {
	expiresAt := time.Now().Add(time.Duration(cfg.JWTExpiresHours) * time.Hour)
	claims := Claims{
		AdminID:  admin.ID,
		Username: admin.Username,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(expiresAt),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			Subject:   admin.Username,
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	signed, err := token.SignedString([]byte(cfg.JWTSecret))
	return signed, expiresAt, err
}

func ParseToken(cfg config.Config, rawToken string) (*Claims, error) {
	token, err := jwt.ParseWithClaims(rawToken, &Claims{}, func(token *jwt.Token) (any, error) {
		if token.Method != jwt.SigningMethodHS256 {
			return nil, errors.New("unexpected token signing method")
		}
		return []byte(cfg.JWTSecret), nil
	})
	if err != nil {
		return nil, err
	}

	claims, ok := token.Claims.(*Claims)
	if !ok || !token.Valid {
		return nil, errors.New("invalid token")
	}

	return claims, nil
}
