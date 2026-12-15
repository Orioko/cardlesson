# CardLesson

An app for learning foreign words: a React web app, an Expo mobile app and a small Go server that keeps them in sync.

## Features

- Personal dictionary with search
- Repetition, spelling and irregular verbs practice
- Timer with personal records
- Interface in English, Russian and Korean
- Offline-first: changes are queued on the device and sent when the server is reachable
- Weekly backup reminder

## Stack

| Part | Technologies |
| --- | --- |
| Web (`src/`) | React 19, TypeScript, Vite, PrimeReact, React Router, i18next, Sass |
| Mobile (`mobile/`) | Expo, React Native, React Navigation, AsyncStorage |
| Server (`backend/`) | Go, SQLite, bcrypt, token auth, login rate limiting, daily backups |
| Shared (`shared/`) | API client, offline sync, practice logic, types and constants used by web and mobile |
| Tooling | ESLint, Prettier, Husky, lint-staged, GitHub Actions: checks on every PR and deploy to GitHub Pages |

## Run locally

Requires Node 24 (see `.nvmrc`), Yarn 1 and Go.

```bash
yarn
cp .env.example .env.local
yarn dev
```

The web app opens on http://localhost:5173 and talks to the API on http://localhost:8080:

```bash
cd backend
go run ./cmd/cardlesson
```

Mobile app:

```bash
yarn --cwd mobile install
yarn mobile:start
```

Server settings and commands are described in [backend/README.md](backend/README.md).
