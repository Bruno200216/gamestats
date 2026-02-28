package main

import (
	"log"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"

	"gamestats/internal/api"
	"gamestats/internal/db"
	"gamestats/internal/models"
)

func main() {
	// Load .env if present
	_ = godotenv.Load()
	// Database
	dbPath := os.Getenv("DB_PATH")
	gdb := db.Open(dbPath)
	if err := gdb.AutoMigrate(&models.Player{}, &models.PochaGame{}, &models.Lobby{}); err != nil {
		log.Fatalf("auto-migrate failed: %v", err)
	}

	// HTTP server
	r := gin.Default()

	// Basic CORS for local dev
	r.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	})

	app := &api.App{DB: gdb}
	app.RegisterRoutes(r)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	srv := &http.Server{
		Addr:              ":" + port,
		Handler:           r,
		ReadHeaderTimeout: 5 * time.Second,
	}
	log.Printf("Server listening on %s", srv.Addr)
	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatalf("server error: %v", err)
	}
}
