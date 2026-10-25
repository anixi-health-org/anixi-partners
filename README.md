# Anixi for Partners

The web portal for **Insurance partners** (medical schemes, administrators, health insurers) and
**Corporate partners** (employers, unions, wellness programmes) of Anixi Health. Partners sponsor
chronic care programmes for the Warriors they cover, upload eligibility lists, see de-identified
outcomes and, for insurers only, follow up members who chose to share with the insurer's care team.

The product spec is [`docs/PLAN.md`](docs/PLAN.md).

## How it fits the ecosystem

| Piece | Role |
|---|---|
| `anixi-backend` (`apps/sponsors`) | Source of truth. Enforces consent, small-number suppression, roles and audit. This portal only renders what it returns. |
| `anixi-partners` (this repo) | Partner portal, `X-Client: partner-web`. Only `staff` accounts can sign in here. |
| `anixi-admin-panel` | Anixi ops review applications, record DPA dates, activate programmes, suspend organisations. |
| `anixi-mobile-expo` | Warriors see **Benefits**, join with a code or from a list, and choose what to share. |
| `anixi-portal` | Doctors see a programme badge and what is covered on the Warrior's chart. |
| `anixi-agents` | Ayah can explain a Warrior's benefits through `/internal/v1/`. |

Hard rules the UI follows (the API enforces them regardless):

- Every number comes from the API. Suppressed cells (`{ value: null, suppressed: true }`) render as
  "Hidden (fewer than N people)" with a tooltip, never as 0.
- Navigation and buttons follow `myPermissions` from `GET /api/v1/sponsors/mine/`. Care management is
  insurer only. Corporate partners never see per-person health information.
- Every outcomes, export and report screen shows the no-underwriting notice.
- The audit log never shows which Warrior joined or left a programme.
- No em dashes in UI text (enforced by ESLint), South African English.

## Setup

Requirements: Node 20.19+ (see `.nvmrc`) and a running Anixi API.

```bash
nvm use
npm install
cp .env.example .env.local   # optional, see below
npm run dev                  # http://localhost:3100
```

The API must allow CORS from `http://localhost:3100` (and `http://127.0.0.1:3100`). Partner routes live
in `apps/sponsors` on the backend branch `feat/insurance-corporate-partners`. Until that branch is merged,
run that backend (for example a worktree on another port) and point `.env.local` at it, e.g.
`VITE_ANIXI_API_URL=http://127.0.0.1:8020`. The default dev API URL is `http://127.0.0.1:8000` when
`VITE_ANIXI_API_URL` is unset.

### Environment

| Variable | Default | Notes |
|---|---|---|
| `VITE_ANIXI_API_URL` | `http://127.0.0.1:8000` in development, empty in production builds | Base URL of the Django API, no trailing slash. Production builds must set it. |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server on port 3100 |
| `npm run build` | Type check, then production build to `dist/` |
| `npm run preview` | Serve the production build on port 3100 |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run lint` | ESLint flat config (TypeScript, React hooks, no em dashes) |
| `npm test` | Vitest + Testing Library, run once |

## Architecture

```
src/
  services/api.ts        One HTTP hub: tokens, refresh, envelopes, errors
  services/*.ts          Thin typed wrappers per area (auth, organizations, programmes, ...)
  services/types.ts      API shapes (camelCase, mirrors apps/sponsors/services/serializers.py)
  auth/                  AuthProvider, useAuth, RequireAuth
  lib/                   Pure helpers with colocated tests (suppression, permissions, flags, routing, ...)
  components/            Shell, metrics, chips, notices, feedback states
  pages/<area>/          One folder per route area
```

- **HTTP hub** (`src/services/api.ts`): JWT access and refresh tokens in `localStorage`
  (`anixi_partner_access`, `anixi_partner_refresh`), expiry check with a 30 second skew, a single
  in-flight refresh shared by concurrent requests, 401 then refresh once and retry, a second 401 signs
  out. Every request sends `X-Client: partner-web`. Envelopes `{ success, data, error, metadata }` are
  unwrapped and failures throw `ApiError(message, status)`.
- **Data**: TanStack Query. Query keys are `[area, orgId, ...filters]`. 4xx errors are not retried.
- **Routing** (React Router 7):
  - Public: `/login`, `/signup`, `/invite/:token`
  - Signed in: `/` decides where to go (last organisation, the only one, `/orgs` picker,
    `/application` status, or `/apply`)
  - Organisation shell `/o/:orgId`: overview, `programmes`, `programmes/new`, `programmes/:id`,
    `programmes/:id/edit`, `eligibility`, `outcomes`, `care`, `care/:enrolmentId`, `team`, `reports`,
    `audit`, `settings`
- **Styling**: Tailwind 3 with the doctor portal's brand palette (`anixi-teal`, `anixi-green`,
  `anixi-beige`, ...) and Inter.

## Testing

Unit tests cover the API hub (envelopes, refresh, single in-flight refresh, sign out), suppression
formatting, permission-based navigation, care flag labels, the CSV template, the routing decision after
sign in, programme form payloads, next steps and the audit privacy rules.

```bash
npm test
```
