package config

import (
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

type Config struct {
	Addr           string
	DBPath         string
	AllowedOrigins []string
	TrustProxy     bool // behind Caddy: take the client IP from X-Forwarded-For
	SessionTTL     time.Duration
	BackupDir      string
	BackupKeep     int // how many recent copies to keep; 0 disables backups
}

func Load() (Config, error) {
	cfg := Config{
		Addr:   env("CARDLESSON_ADDR", ":8080"),
		DBPath: env("CARDLESSON_DB", "./data/cardlesson.db"),
		AllowedOrigins: splitList(env("CARDLESSON_ALLOWED_ORIGINS",
			"http://localhost:5173,http://localhost:4173,http://localhost:8081")),
		TrustProxy: os.Getenv("CARDLESSON_TRUST_PROXY") == "1",
	}
	days, err := strconv.Atoi(env("CARDLESSON_SESSION_DAYS", "90"))
	if err != nil || days < 1 {
		return Config{}, fmt.Errorf("CARDLESSON_SESSION_DAYS: must be a whole number of days above 0")
	}
	cfg.SessionTTL = time.Duration(days) * 24 * time.Hour
	cfg.BackupDir = env("CARDLESSON_BACKUP_DIR", filepath.Join(filepath.Dir(cfg.DBPath), "backups"))
	cfg.BackupKeep, err = strconv.Atoi(env("CARDLESSON_BACKUP_KEEP", "14"))
	if err != nil || cfg.BackupKeep < 0 {
		return Config{}, fmt.Errorf("CARDLESSON_BACKUP_KEEP: must be a whole number from 0 (0 disables backups)")
	}
	for _, o := range cfg.AllowedOrigins {
		if !strings.HasPrefix(o, "http://") && !strings.HasPrefix(o, "https://") {
			return Config{}, fmt.Errorf("CARDLESSON_ALLOWED_ORIGINS: %q must be an origin such as https://orioko.github.io, without a path", o)
		}
	}
	return cfg, nil
}

func env(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

func splitList(s string) []string {
	var out []string
	for _, part := range strings.Split(s, ",") {
		if p := strings.TrimRight(strings.TrimSpace(part), "/"); p != "" {
			out = append(out, p)
		}
	}
	return out
}
