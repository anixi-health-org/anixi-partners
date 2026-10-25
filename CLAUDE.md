# Project Instructions

## What this is
**Anixi for Partners**: the web portal for Insurance partners (medical schemes, insurers) and Corporate partners (employers) who sponsor chronic care for Warriors. Product spec: `docs/PLAN.md`. Backend: `anixi-backend/apps/sponsors` (Django, source of truth). This is its own git repo inside the five-repo workspace.

## Tech stack
React 19, Vite 7, TypeScript (strict), Tailwind 3 (doctor portal palette), React Router 7 (`react-router`), TanStack Query 5, Vitest + Testing Library. Node 20.19+ (`.nvmrc`).

## Code style
- All HTTP goes through `src/services/api.ts` (tokens `anixi_partner_access` / `anixi_partner_refresh`, refresh once on 401, envelope unwrapping, `X-Client: partner-web`). Area modules in `src/services/*.ts` stay thin and typed; shapes live in `src/services/types.ts`
- Pure logic in `src/lib/` with a colocated `*.test.ts`
- Pages in `src/pages/<area>/`, shared UI in `src/components/`
- Do not mutate objects in place

## Product rules (hard)
- Never fabricate data. Every number comes from the API; empty states say what to do next
- Suppressed cells render as "Hidden (fewer than N people)" via `lib/suppression.ts`, never 0
- Nav and buttons follow `myPermissions` (`lib/permissions.ts`). Care management is insurer only. Corporate partners never see per-person health data
- Outcomes, export and report screens show `NoUnderwritingNotice`
- Audit log hides Warrior identities (`lib/audit.ts`)
- No em dashes in UI text (ESLint enforces). South African English: organisation, programme
- Accessible (labels, focus rings, keyboard) and usable at 375px

## Testing
- `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` must all pass

## Build & run
- `npm run dev` on `:3100`; API from `VITE_ANIXI_API_URL` (dev default `http://127.0.0.1:8000`)

## Conventions
- Branch `dev` for work; merge to `main` for production (Vercel production deploys from `main`)
- Conventional commits (`feat:`, `fix:`)
- Timezone `Africa/Johannesburg` for display
