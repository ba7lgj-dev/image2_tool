package server

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

type apiError struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

func ok(c *gin.Context, data any) {
	c.JSON(http.StatusOK, gin.H{
		"ok":   true,
		"data": data,
	})
}

func fail(c *gin.Context, status int, code string, message string) {
	c.JSON(status, gin.H{
		"ok": false,
		"error": apiError{
			Code:    code,
			Message: message,
		},
	})
}
