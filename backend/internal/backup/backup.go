// Package backup keeps daily copies of the database on the server.
package backup

import (
	"context"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"time"
)

const (
	prefix = "cardlesson-"
	suffix = ".db"
)

// Snapshotter makes a consistent copy of the database (store.Store.Backup).
type Snapshotter interface {
	Backup(ctx context.Context, dest string) error
}

// Daily puts a copy of the database into dir once a day (cardlesson-YYYY-MM-DD.db) and keeps the last keep copies.
type Daily struct {
	Store Snapshotter
	Dir   string
	Keep  int
	Now   func() time.Time
}

// Run checks every hour whether a copy for today exists, until ctx is cancelled.
func (d *Daily) Run(ctx context.Context) {
	ticker := time.NewTicker(time.Hour)
	defer ticker.Stop()
	for {
		if path, err := d.EnsureToday(ctx); err != nil {
			slog.Error("бэкап базы не сделан", "err", err)
		} else if path != "" {
			slog.Info("бэкап базы сохранён", "file", path)
		}
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}

// EnsureToday makes a copy for today unless it exists and removes the extra old ones.
// It returns the path of the new copy, or "" if today already had one.
func (d *Daily) EnsureToday(ctx context.Context) (string, error) {
	if err := os.MkdirAll(d.Dir, 0o750); err != nil {
		return "", fmt.Errorf("папка бэкапов: %w", err)
	}
	now := time.Now
	if d.Now != nil {
		now = d.Now
	}
	path := filepath.Join(d.Dir, prefix+now().Format("2006-01-02")+suffix)
	if _, err := os.Stat(path); err == nil {
		return "", d.prune()
	}
	// Write to a temporary file and rename it, so an unfinished copy never looks complete.
	tmp := path + ".tmp"
	os.Remove(tmp)
	if err := d.Store.Backup(ctx, tmp); err != nil {
		os.Remove(tmp)
		return "", err
	}
	if err := os.Rename(tmp, path); err != nil {
		return "", err
	}
	return path, d.prune()
}

func (d *Daily) prune() error {
	entries, err := os.ReadDir(d.Dir)
	if err != nil {
		return err
	}
	var files []string
	for _, e := range entries {
		if !e.IsDir() && strings.HasPrefix(e.Name(), prefix) && strings.HasSuffix(e.Name(), suffix) {
			files = append(files, e.Name())
		}
	}
	slices.Sort(files) // the date is in the name, so alphabetical order is chronological
	for len(files) > d.Keep {
		if err := os.Remove(filepath.Join(d.Dir, files[0])); err != nil {
			return err
		}
		files = files[1:]
	}
	return nil
}
