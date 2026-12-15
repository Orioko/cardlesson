package main

import (
	"bufio"
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"cardlesson/internal/api"
	"cardlesson/internal/backup"
	"cardlesson/internal/config"
	"cardlesson/internal/store"
)

const usage = `cardlesson commands:
  serve                  run the server (default)
  set-password <login>   set a new password (read from stdin) and close all sessions of the user
  backup <file>          consistent copy of the database, safe on a running server
  healthcheck            check that the server responds (for Docker)`

func main() {
	slog.SetDefault(slog.New(slog.NewTextHandler(os.Stdout, nil)))
	if err := run(os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func run(args []string) error {
	command := "serve"
	if len(args) > 0 {
		command = args[0]
	}
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	if command == "healthcheck" {
		return healthcheck(cfg)
	}

	st, err := store.Open(cfg.DBPath)
	if err != nil {
		return fmt.Errorf("database %s: %w", cfg.DBPath, err)
	}
	defer st.Close()

	switch command {
	case "serve":
		return serve(cfg, st)
	case "set-password":
		if len(args) != 2 {
			return errors.New("login required: cardlesson set-password <login>")
		}
		return setPassword(st, args[1])
	case "backup":
		if len(args) != 2 {
			return errors.New("file required: cardlesson backup /data/backup.db")
		}
		if err := st.Backup(context.Background(), args[1]); err != nil {
			return err
		}
		fmt.Println("Database copy saved to", args[1])
		return nil
	default:
		return fmt.Errorf("unknown command %q\n\n%s", command, usage)
	}
}

func serve(cfg config.Config, st *store.Store) error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	app := api.New(cfg, st)
	go app.RunMaintenance(ctx)
	if cfg.BackupKeep > 0 {
		daily := &backup.Daily{Store: st, Dir: cfg.BackupDir, Keep: cfg.BackupKeep}
		go daily.Run(ctx)
	}

	srv := &http.Server{
		Addr:              cfg.Addr,
		Handler:           app.Handler(),
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       120 * time.Second,
	}
	errCh := make(chan error, 1)
	go func() {
		slog.Info("CardLesson API started", "addr", cfg.Addr, "db", cfg.DBPath, "origins", cfg.AllowedOrigins)
		errCh <- srv.ListenAndServe()
	}()

	select {
	case err := <-errCh:
		return err
	case <-ctx.Done():
	}
	slog.Info("shutting down")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	return srv.Shutdown(shutdownCtx)
}

func setPassword(st *store.Store, login string) error {
	ctx := context.Background()
	user, err := st.UserByLogin(ctx, api.NormalizeLogin(login))
	if errors.Is(err, store.ErrNotFound) {
		return fmt.Errorf("user %q not found", login)
	}
	if err != nil {
		return err
	}
	fmt.Fprint(os.Stderr, "New password: ")
	line, err := bufio.NewReader(os.Stdin).ReadString('\n')
	if err != nil && line == "" {
		return errors.New("no password entered")
	}
	password := strings.TrimRight(line, "\r\n")
	if msg := api.ValidatePassword(password); msg != "" {
		return errors.New(msg)
	}
	hash, err := api.HashPassword(password)
	if err != nil {
		return err
	}
	if err := st.SetPassword(ctx, user.ID, hash); err != nil {
		return err
	}
	if err := st.DeleteUserSessions(ctx, user.ID); err != nil {
		return err
	}
	fmt.Println("Password changed, all sessions of the user are closed.")
	return nil
}

func healthcheck(cfg config.Config) error {
	addr := cfg.Addr
	if strings.HasPrefix(addr, ":") {
		addr = "127.0.0.1" + addr
	}
	client := http.Client{Timeout: 3 * time.Second}
	resp, err := client.Get("http://" + addr + "/api/health")
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("health: %s", resp.Status)
	}
	return nil
}
