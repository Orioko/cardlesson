# CardLesson API

Go backend for the web app (`../src`) and the mobile app (`../mobile`). It stores profiles,
dictionaries, language settings and timer records in a single SQLite file.

- Go 1.27, the standard library plus `modernc.org/sqlite` (no CGO) and `bcrypt`.
- Passwords are hashed with bcrypt. A session is a random token sent as `Authorization: Bearer …`;
  the database keeps only its SHA-256. Sign-in attempts are rate limited per IP and per login.
- CORS is open only to the origins listed in `CARDLESSON_ALLOWED_ORIGINS`.

## Run locally

```powershell
cd backend
go run ./cmd/cardlesson
```

The API listens on `http://localhost:8080` and stores data in `backend/data/cardlesson.db`.
The web app uses this address by default (`VITE_API_URL`, see `../.env.example`).

Tests: `go test ./...`

## Environment variables

| Variable | Default | Meaning |
| --- | --- | --- |
| `CARDLESSON_ADDR` | `:8080` | HTTP listen address |
| `CARDLESSON_DB` | `./data/cardlesson.db` | database file |
| `CARDLESSON_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:4173,http://localhost:8081` | origins allowed to call the API from a browser |
| `CARDLESSON_TRUST_PROXY` | — | `1` behind Caddy: take the client IP from `X-Forwarded-For` |
| `CARDLESSON_SESSION_DAYS` | `90` | how long a sign-in lasts |
| `CARDLESSON_BACKUP_DIR` | database folder + `/backups` | where daily copies go |
| `CARDLESSON_BACKUP_KEEP` | `14` | how many recent copies to keep; `0` disables backups |

## Commands

```
cardlesson serve                 run the server (default)
cardlesson set-password <login>  set a new password from stdin and close all sessions of the user
cardlesson backup <file>         consistent copy of the database, safe on a running server
cardlesson healthcheck           health check for Docker
```

## API

Every response is JSON. Errors look like `{"error": "code", "message": "text"}`.

| Method and path | What it does |
| --- | --- |
| `GET /api/health` | the server and the database are up |
| `POST /api/auth/register` `{email, password}` | sign up → `{token, user}` |
| `POST /api/auth/login` `{email, password}` | sign in → `{token, user}` |
| `POST /api/auth/logout` | close the current session |
| `GET /api/auth/me` | current user |
| `GET /api/words` | dictionary, newest first |
| `POST /api/words` | add a word; a duplicate returns `409 duplicate_word` |
| `POST /api/words/import` `{words: [...]}` | add a batch, skipping duplicates → `{addedCount, duplicatesCount, errorCount, words}` |
| `POST /api/words/dedupe` | remove repeated words → `{duplicatesCount, uniqueWordsCount}` |
| `PATCH /api/words/{id}` | update the fields sent |
| `DELETE /api/words/{id}` | delete a word |
| `GET /api/settings` / `PUT /api/settings` | `{appLanguage, frontCardLanguage, selectedLanguages, backupReminder}` |
| `GET /api/timer-records` | `{"1": [...], "3": [...]}`, the last 5 results per duration |
| `POST /api/timer-records` `{minutes, wordsCompleted}` | save a result |
| `DELETE /api/timer-records` | clear the records |

A login is an email or a short name (`[a-zA-Z0-9._-]{2,64}`), stored in lower case.

## Security

In place:

- **Passwords** are stored only as bcrypt hashes; sign-up requires at least 8 characters.
- **Sessions** use a random 32-byte token in the `Authorization` header. The database keeps only its
  SHA-256, so a leaked database does not let anyone into a session. Sign-out and a password change
  revoke tokens.
- **Password guessing**: at most 10 attempts in a row per IP and 20 per login from any address.
  An unknown login takes as long to answer as a wrong password.
- **Data isolation**: every query for words, settings and records is scoped to the token owner;
  another user's word returns 404. All SQL is parameterized.
- **Input limits**: 64 KB request bodies (8 MB for import), unknown JSON fields are rejected with 400,
  at most 20,000 words per user.
- **CORS** allows only the origins in `CARDLESSON_ALLOWED_ORIGINS`. No cookies are used, so CSRF
  does not apply.
- **Frontend**: the production build ships a Content Security Policy, so a foreign script cannot load
  and requests may go only to the site itself and to the API in `VITE_API_URL`.
- **Transport**: Caddy serves HTTPS with HSTS; the container does not run as root.

On deploy:

1. Set `VITE_API_URL` in the GitHub repository variables before the build: both requests and the CSP
   depend on it.
2. Turn on **Enforce HTTPS** in the GitHub Pages settings.
3. Check dependencies from time to time:

   ```powershell
   yarn audit --groups dependencies
   cd backend; go run golang.org/x/vuln/cmd/govulncheck@latest ./...
   ```

Deliberate trade-offs: the token lives in `localStorage`, the usual setup for an SPA calling an API
on another domain, with the CSP guarding against theft through XSS; sign-up reports that an email
is already taken.

## Migrating data from the old version

The old version kept everything in the browser's `localStorage` (and in AsyncStorage on the phone).
On the first sign-in or sign-up with the same email the app moves that profile's words, records and
settings from the device to the server (`src/utils/legacyMigration.ts`,
`mobile/src/shared/storage/legacyMigration.ts`). The old data stays in place as a copy.

## Hosting on a home PC (weekdays 10:00–20:00)

The site stays on GitHub Pages, and both the site and the app work without the server: words, records
and settings are saved on the device. The PC server is needed only to sync: during its hours the
clients send their pending changes and fetch data the device does not have yet (a new browser,
a new phone). The schedule lives in `shared/constants/serverSchedule.ts` and in
`deploy/windows/cardlesson-pc.env`; change both together.

When clients contact the server (traffic stays minimal):

- on launch, on return to the app or the tab, after a word changes and when the network comes back;
- on a timer only with pending changes and only within server hours: one attempt every 5 minutes.
  Outside the schedule there are no timed requests at all.

Limitations: signing in or signing up on a new device works only within server hours. If the PC is off
on a weekday, changes wait for the next start.

### Tunnel (HTTPS from outside)

GitHub Pages is served over HTTPS, so the API needs HTTPS and a stable address too. No router port has
to be opened: the server listens only on `127.0.0.1` and is reachable from outside through a tunnel.

- **Tailscale Funnel** (recommended, free, no domain needed): a stable address
  `https://<pc-name>.<tailnet>.ts.net`. Install Tailscale, sign in, and enable HTTPS certificates and
  Funnel for this device in the admin console. The start script runs `tailscale funnel --bg 8080`
  and the stop script turns Funnel off.
- **Cloudflare Tunnel** (`CARDLESSON_TUNNEL=cloudflared`): needs your own domain on Cloudflare and
  a named tunnel (`cloudflared tunnel create cardlesson`, routed to `http://127.0.0.1:8080`).
  A quick `trycloudflare.com` tunnel does not work because its address changes on every start.

### Setup

```powershell
cd backend\deploy\windows
copy cardlesson-pc.env.example cardlesson-pc.env   # database paths, tunnel
.\build.ps1                                        # tests and bin\cardlesson.exe
.\start.ps1 -Force                                 # check that it starts now
.\register-schedule.ps1                            # scheduled tasks: start at 10:00 and on sign-in, stop at 20:00
```

Then point the clients at the tunnel address:

- site: GitHub → Settings → Secrets and variables → Actions → Variables → `VITE_API_URL`;
- app: `EXPO_PUBLIC_API_URL` in the EAS build (`mobile/eas.json` or `eas env`).

Both the server and the clients treat tunnel responses without a server behind them
(502/503/504/530) as "offline", the same as no response, so pending changes are not lost.

Logs and backups sit next to the database (`scheduler.log`, `server.log`, `backups\`). A copy of the
database is made on the first start of the day, and the last `CARDLESSON_BACKUP_KEEP` copies are kept.
Keep the database folder on a disk covered by your regular backups.
To remove the scheduled tasks: `.\register-schedule.ps1 -Unregister`.

## Deploy: VPS + Docker + Caddy

The frontend stays on GitHub Pages and the API runs on a small VPS (Hetzner CX22 or similar,
about €4/month). GitHub Pages is served over HTTPS, so the API must be too; Caddy gets the certificate.

1. An Ubuntu server with Docker (`curl -fsSL https://get.docker.com | sh`).
2. A domain for the API: an A record `api.<your-domain>` → the server IP. Without a domain the free
   `<ip-with-dashes>.sslip.io` works, for example `203-0-113-10.sslip.io`.
3. Copy the `backend` folder to the server (for example, `git clone` the repository), then:

   ```bash
   cd cardlesson/backend/deploy
   cp .env.example .env && chmod 600 .env && nano .env   # domain and CARDLESSON_ALLOWED_ORIGINS
   mkdir -p data && sudo chown 10001 data                  # the container user
   docker compose up -d --build
   curl https://<domain>/api/health                        # {"ok":true}
   ```

4. In GitHub: Settings → Secrets and variables → Actions → Variables → `VITE_API_URL` =
   `https://<domain>`. The next push to `main` builds the frontend with this address.
5. Mobile app: `EXPO_PUBLIC_API_URL=https://<domain>` in the EAS build
   (`mobile/eas.json` → `build.production.env`, or `eas env`).
6. Backups. Once a day the server puts a copy of the database into `deploy/data/backups`
   (`cardlesson-YYYY-MM-DD.db`) and keeps the last 14. These copies live on the same disk and do not
   survive a failure of the VPS itself, so turn on snapshots at the host (Hetzner "Backups", +20% to
   the price) or pull the files to your machine, for example:

   ```bash
   scp root@<IP>:/root/cardlesson/backend/deploy/data/backups/*.db ./cardlesson-backups/
   ```

   To restore: stop `api`, put the chosen copy in place of `data/cardlesson.db`, start it again.
   The web app can also remind you once a week to download the dictionary as a file
   (Settings → Words backup); the file goes back in with the Import Words button.

Updates: `git pull && docker compose up -d --build`; database migrations run on their own.
