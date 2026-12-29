FoosballUnity
=============

Frontend (React 19 + TypeScript + Vite) for the foosball / table soccer tournament organizer. This repo also hosts the `docker-compose.yml` that orchestrates the full stack (frontend + backend + database).

The backend lives in a sibling repo:

```
git clone https://github.com/thaestrup/TableSoccerREST.git ../TableSoccerREST
```

Layout expected by `docker-compose.yml`:

```
parent-folder/
├── FoosballUnity/      # this repo (run compose from here)
│   └── docker-compose.yml
└── TableSoccerREST/    # sibling — backend
```

Services
--------

| Service  | Image                                 | Port | Notes                                                       |
|----------|---------------------------------------|------|-------------------------------------------------------------|
| mariadb  | `mariadb:10.11`                       | 3306 | Reachable from this machine only                            |
| backend  | `eclipse-temurin:21-jre`              | 5051 | Quarkus. Flyway creates and updates the schema on startup   |
| frontend | `node:24-alpine` (dev)                | 4200 | Vite dev server against bind-mounted source                 |
| frontend | `nginx:alpine` (prod, published)      | 8080 | Static build. Forwards `/api` to the backend                |

Security
--------

**Run this on a trusted network only.** There is no login: anyone who can open
the app or reach port 5051 can see all players and photos, and change or
delete all data. To use it from outside, put it behind a reverse proxy that
requires a login, and block port 5051.

Set `DB_PASSWORD` and `DB_ROOT_PASSWORD` in `.env` before the first start.

Quick start
-----------

```
./scripts/init-env.sh                       # creates .env from .env.example (no-op if present)
podman compose up -d --build                # dev: Vite on http://localhost:4200
```

The first start downloads images and dependencies and takes a few minutes. A
new database has no players; add them on the players page.

After an update that changes `package.json`, run `npm ci` before starting the
dev stack, because it uses the `node_modules` in this folder.

Run from registry
-----------------

To run without the source code, use `docker-compose.registry.yml`. It pulls the
backend and frontend from GHCR.

```
podman compose -f docker-compose.registry.yml up -d
# http://<this machine>:${FRONTEND_PORT:-8080}
```

Pin a version with `TAG`, without the `v`:
`TAG=1.0.0 podman compose -f docker-compose.registry.yml up -d`.

If the app is served over HTTPS by a proxy in front of it, set
`ALLOWED_ORIGINS` to its public address, e.g. `https://foosball.example.com`.

### Release flow

Images are built and pushed by `.github/workflows/docker-publish.yml` on any `v*` tag. To cut a release:

```
git tag v1.0.0
git push origin v1.0.0
```

The workflow publishes `ghcr.io/thaestrup/foosballunity:1.0.0` (plus `1.0`, `1`, and `latest`). The backend repo (`TableSoccerREST`) has a matching workflow — tag both repos together to keep versions aligned.

Production-style run
--------------------

Same as the registry setup, but builds both images from source:

```
podman compose down                         # stop dev first if it's running
podman compose -f docker-compose.prod.yml up -d --build
```

All three compose files use host networking and the same container names, so
only one can run at a time. They share the database volume.

Configuration (.env)
--------------------

- `VITE_BACKEND_URL` — backend URL used by the dev server. The nginx image
  uses `/api` instead.
- `FRONTEND_PORT` — port for the web app in prod (default `8080`). Use `>=1024`
  with rootless containers.
- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_ROOT_PASSWORD` — used when the
  database is first created. Changing them later does not change an existing
  database.
- `ALLOWED_ORIGINS` — browser origins the backend accepts.

The frontend image also reads `BACKEND_URL` (default `http://localhost:5051`),
the address nginx forwards `/api` to.

Common commands
---------------

```
podman compose up -d                        # start dev stack
podman compose down                         # stop, keep data
podman compose down -v                      # stop and DELETE the database
podman compose logs -f backend              # tail one service
podman compose restart backend              # restart one service
```

The data lives in the `football_mariadb-data` volume.

Local development (without Docker)
----------------------------------

If you'd rather run Vite directly against a backend that's already up:

```
npm install
npm run dev               # Vite dev server on http://localhost:4200
```

Useful scripts:

| Script                 | What it does                                                                |
|------------------------|-----------------------------------------------------------------------------|
| `npm run dev`          | Vite dev server with HMR                                                    |
| `npm run build`        | `tsc -b` then `vite build` → `dist/`                                        |
| `npm run preview`      | Serve the built `dist/` locally for a smoke test                            |
| `npm run lint`         | ESLint over `src/`                                                          |
| `npm run test`         | Vitest in watch mode                                                        |
| `npm run test:run`     | Vitest single-pass (TZ pinned to UTC for deterministic snapshots)           |
| `npm run test:contract`| Run contract tests against a live backend (set `VITE_CONTRACT_BASE` first)  |
| `npm run format`       | Prettier write                                                              |

`npm run dev` reads `VITE_BACKEND_URL` from `.env` (default `http://localhost:5051`).

Stack
-----

- React 19 + TypeScript (strict)
- Vite 8 build / dev server
- TanStack Router (file-based) + TanStack Query
- React Hook Form + Zod for forms and schema-at-the-edge runtime parsing
- Recharts for the rankings chart
- Vitest + Testing Library + MSW for unit, integration, snapshot, and contract tests
- ESLint + Prettier
- GitHub Actions CI runs type-check / lint / test / build on every push (see `.github/workflows/ci.yml`)
