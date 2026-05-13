package captcha

import (
	"context"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"
)

type RedisStore struct {
	client *redis.Client
	ttl    time.Duration
}

func NewRedisStore(client *redis.Client, ttl time.Duration) *RedisStore {
	return &RedisStore{
		client: client,
		ttl:    ttl,
	}
}

func (s *RedisStore) Set(id string, value string) error {
	return s.client.Set(context.Background(), key(id), value, s.ttl).Err()
}

func (s *RedisStore) Get(id string, clear bool) string {
	if strings.TrimSpace(id) == "" {
		return ""
	}

	ctx := context.Background()
	value, err := s.client.Get(ctx, key(id)).Result()
	if err != nil {
		return ""
	}

	if clear {
		_ = s.client.Del(ctx, key(id)).Err()
	}

	return value
}

func (s *RedisStore) Verify(id, answer string, clear bool) bool {
	stored := strings.TrimSpace(s.Get(id, clear))
	answer = strings.TrimSpace(answer)
	if stored == "" || answer == "" {
		return false
	}
	return strings.EqualFold(stored, answer)
}

func key(id string) string {
	return "captcha:" + id
}
