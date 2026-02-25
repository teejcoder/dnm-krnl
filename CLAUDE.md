# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development
pnpm install          # Install all workspace dependencies
pnpm dev              # Start Next.js dev server (http://localhost:3000)
pnpm build            # Build Next.js app

# Database
pnpm supabase:start   # Start local Supabase (prints local keys)
pnpm supabase:stop    # Stop local Supabase
pnpm db:reset         # Reset DB — runs all migrations + seed.sql

# Workers (run in separate terminals)
pnpm worker:jobs      # Process job queue (compliance drift simulation)
pnpm worker:outbox    # Drain notification outbox
pnpm worker           # Run both workers

# Unit tests (vitest, no Supabase needed)
pnpm test             # Run all unit tests
pnpm --filter @dnm/kernel test  # Run tests for a single package

# E2E tests (requires Supabase running + .env populated)
pnpm test:e2e         # Run Playwright tests headlessly
pnpm test:e2e:ui      # Open Playwright UI mode
pnpm test:e2e:debug   # Run with debugger attached
```

Stripe webhook forwarding (needed for billing flows in dev):
```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

## E2E Test Structure

```
apps/web/
  playwright.config.ts        # Playwright config — single Chromium worker, auto-starts dev server
  e2e/
    constants.ts              # TEST_USER credentials, AUTH_STATE_PATH, AUTH_STATE_REL
    global-setup.ts           # Runs once before suite: creates e2e@driftmon.test, drives full
                              #   onboarding via browser, saves session to e2e/.auth/user.json
    helpers/
      db.ts                   # Service-role DB helpers: getTestUserContext, seedFinding,
                              #   getFirstCheck, createTestUser
    tests/
      auth.spec.ts            # Auth guards, login success/failure, logout
      onboarding.spec.ts      # 4-step onboarding with a fresh per-run user
      policies.spec.ts        # List, create (text + URL type)
      checks.spec.ts          # List, create with frequency select, Run Checks button
      findings.spec.ts        # DB-seeded finding, Resolve button, "Resolved" badge
      billing.spec.ts         # FREE badge, upgrade prompt, plan limits table
```

Specs that need the shared authenticated user call `test.use({ storageState: AUTH_STATE_REL })` at the file level. The `onboarding.spec.ts` creates its own fresh user via `createTestUser()` so it doesn't conflict with the global test account.

## Architecture

This is a **pnpm monorepo** with three main packages:

### `packages/kernel` (`@dnm/kernel`)
Framework-agnostic multi-tenant infrastructure. All services accept a Supabase client as their first parameter — not tied to Next.js, directly testable.

- **`authService`** — `requireUser()`, `getActiveOrgOrThrow()` (returns `{ user, org, orgId, profile }`)
- **`orgService`** — create/list/switch orgs, invites, roles
- **`billingService`** — Stripe checkout, webhook handling (`handleWebhookEvent`), plan lookup
- **`featureService`** — entitlement resolution with precedence: user override → org override → plan entitlement; `checkLimit()` throws `LimitExceededError`
- **`usageService`** — event tracking and monthly counts
- **`auditService`** — append-only audit log
- **`jobService`** — enqueue/claim/complete/fail jobs
- **`notificationService`** — outbox pattern for email/webhook notifications
- **`createServiceClient()`** — service-role Supabase client (bypasses RLS); used in webhooks, workers, and E2E helpers

Import from `@dnm/kernel/server` for server-only functions.

### `packages/module-compliance` (`@dnm/module-compliance`)
The compliance drift monitor domain module. Import from `@dnm/module-compliance/server`.

- **`policyService`** — compliance policies (text or URL source)
- **`checkService`** — scheduled checks (daily/weekly/monthly)
- **`findingService`** — drift findings, resolution
- **`reminderService`** — reminder scheduling
- **`simulateDrift()`** — deterministic drift simulation via hash(source_value + day bucket)

### `apps/web` (`@dnm/web`)
Next.js 15 App Router frontend.

**Route groups:**
- `(marketing)` — landing page, use-case pages
- `(auth)` — login, signup, accept-invite, callback
- `(app)` — authenticated app: dashboard, policies, checks, findings, billing, settings, onboarding

**Server Actions** (`src/actions/`): `policy.ts`, `check.ts`, `finding.ts`, `org.ts`. The standard pattern is: create Supabase client → `getActiveOrgOrThrow()` → `featureService.checkLimit()` → call domain service → `revalidatePath()` → redirect.

**Supabase clients:**
- `@/lib/supabase/server` — server components and actions (uses user session)
- `@/lib/supabase/client` — client components
- `@/lib/supabase/middleware` — session refresh in middleware
- `createServiceClient()` from `@dnm/kernel/server` — for webhooks and workers (service role)

**API routes:** `api/stripe/webhook` (Stripe events), `api/waitlist`

## Database

- All tenant tables have `org_id` column + Row Level Security (RLS)
- RLS helpers: `is_org_member()`, `has_org_role()`, `has_any_org_role()`
- Privileged operations use `SECURITY DEFINER` functions: `insert_audit_log()`, `insert_usage_event()`, `create_org()`, `create_org_invite()`, `accept_org_invite()`
- Every mutation is expected to write to `audit_log` + `usage_events`
- Migrations: `supabase/migrations/`, seed: `supabase/seed.sql`

## Feature Keys & Plan Limits

Feature keys used in `featureService.checkLimit()`: `max_policies`, `max_checks`, `max_runs_per_month`.

| Feature              | Free | Pro    |
|----------------------|------|--------|
| `max_policies`       | 3    | 100    |
| `max_checks`         | 5    | 500    |
| `max_runs_per_month` | 20   | 10,000 |

## Error Types

Defined in `packages/kernel/src/types.ts`:
- `AppError` — base error with `code` and `statusCode`
- `AuthError` — 401, code `AUTH_ERROR`
- `ForbiddenError` — 403, code `FORBIDDEN`
- `LimitExceededError` — 402, code `LIMIT_EXCEEDED`; has `.featureKey` property
