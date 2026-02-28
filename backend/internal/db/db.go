package db

import (
	"fmt"
	"log"
	"os"
	"path/filepath"

	"github.com/glebarez/sqlite"
	"gorm.io/driver/mysql"
	"gorm.io/gorm"
)

var database *gorm.DB

// Open establishes a singleton DB connection. Supports SQLite (default) or MySQL via env.
func Open(dbPath string) *gorm.DB {
	if database != nil {
		return database
	}

	dialect := os.Getenv("DB_DIALECT") // "mysql" or "sqlite"
	switch dialect {
	case "mysql":
		host := getenvDefault("DB_HOST", "127.0.0.1")
		port := getenvDefault("DB_PORT", "3307") // adapted to container mapping 3307:3306
		user := getenvDefault("DB_USER", "root")
		pass := os.Getenv("DB_PASS")
		name := getenvDefault("DB_NAME", "gamestats")
		params := getenvDefault("DB_PARAMS", "charset=utf8mb4&parseTime=True&loc=Local")

		// Ensure DB exists using a server-level connection (no DB in DSN)
		base := fmt.Sprintf("%s:%s@tcp(%s:%s)/", user, pass, host, port)
		dsnNoDB := base + "?" + params
		tmp, err := gorm.Open(mysql.Open(dsnNoDB), &gorm.Config{})
		if err != nil {
			log.Fatalf("failed to connect MySQL server: %v", err)
		}
		if err := tmp.Exec("CREATE DATABASE IF NOT EXISTS `" + name + "` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci").Error; err != nil {
			log.Fatalf("failed to create database: %v", err)
		}

		finalDSN := base + name + "?" + params
		d, err := gorm.Open(mysql.Open(finalDSN), &gorm.Config{})
		if err != nil {
			log.Fatalf("failed to connect MySQL database: %v", err)
		}
		database = d
		return database
	default:
		// SQLite fallback
		if dbPath == "" {
			dbPath = filepath.Join("data", "gamestats.db")
		}
		if err := os.MkdirAll(filepath.Dir(dbPath), 0o755); err != nil {
			log.Fatalf("failed to create data directory: %v", err)
		}
		d, err := gorm.Open(sqlite.Open(dbPath), &gorm.Config{})
		if err != nil {
			log.Fatalf("failed to connect SQLite database: %v", err)
		}
		database = d
		return database
	}
}

// DB returns the previously opened DB connection.
func DB() *gorm.DB {
	if database == nil {
		log.Fatal("database not initialized; call Open() first")
	}
	return database
}

func getenvDefault(key, def string) string {
	v := os.Getenv(key)
	if v == "" {
		return def
	}
	return v
}
