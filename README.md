# Compliance Drift Monitor (DriftMon)

A multi-tenant SaaS application that monitors compliance policies against their defined baselines and alerts when configuration drift is detected. Built on a reusable **Kernel** — a set of framework-agnostic services for auth, organizations, billing, feature flags, usage tracking, and job queuing that can be extracted and applied to any multi-tenant SaaS product.

## Project Intent

This project serves two purposes simultaneously:

**1. A working product** — DriftMon lets teams define compliance policies (SOC 2, HIPAA, GDPR, PCI-DSS, or custom), schedule automated checks, and receive findings when drift from those baselines is detected. Findings can be resolved once addressed.

**2. A SaaS scaffold / reference implementation** — The `packages/kernel` package is intentionally decoupled from the compliance domain. It handles every concern that any multi-tenant SaaS needs: user authentication, organization management, plan-based feature entitlements, Stripe billing, usage metering, audit logging, background job queuing, and outbound notifications. A new domain module (like `module-compliance`) can be added without touching the kernel, and the kernel itself can be extracted into any new product.

The architecture demonstrates how to build a production-quality SaaS on Next.js 15 + Supabase without reaching for an ORM, a separate API layer, or a heavy backend framework.

---

## Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router + Server Actions) |
| Auth & Database | Supabase (local via CLI) — email auth, Postgres, RLS |
| Billing | Stripe — checkout, subscriptions, webhooks |
| UI | Shadcn UI + Tailwind CSS |
| Language | TypeScript (strict) throughout |
| Monorepo | pnpm workspaces |
| Unit tests | Vitest |
| E2E tests | Playwright |

---

## Repo Structure

```
apps/
  web/                    Next.js 15 frontend
    src/
      app/
        (marketing)/      Landing page, use-case pages
        (auth)/           Login, signup, accept-invite, OAuth callback
        (app)/            Authenticated app shell (sidebar layout)
          dashboard/      Stats overview, recent findings
          onboarding/     4-step wizard (org → policy → check → run)
          policies/       CRUD compliance policies
          checks/         CRUD scheduled checks
          findings/       View + resolve drift findings
          billing/        Plan status, upgrade flow
          settings/       Org info, members, audit log
      actions/            Next.js Server Actions (policy, check, finding, org)
      components/         UI components (onboarding steps, resolve/run buttons)
      lib/                Supabase client helpers, auth utils

packages/
  kernel/                 @dnm/kernel — reusable multi-tenant infrastructure
    src/server/
      auth.ts             requireUser, getActiveOrgOrThrow
      org.ts              orgService
      billing.ts          billingService
      feature.ts          featureService (entitlements + limit checks)
      usage.ts            usageService
      audit.ts            auditService
      job.ts              jobService
      notification.ts     notificationService
      supabase.ts         createServiceClient (service role)

  module-compliance/      @dnm/module-compliance — the drift monitor domain
    src/server/
      policy.ts           policyService
      check.ts            checkService
      finding.ts          findingService
      reminder.ts         reminderService
      drift-simulator.ts  deterministic drift simulation

supabase/
  migrations/             Postgres migrations (single init file)
  seed.sql                Plan entitlements seed data
  config.toml             Local Supabase configuration

scripts/
  worker-jobs.ts          Claim + process job queue entries
  worker-outbox.ts        Drain notification outbox
  worker.ts               Run both workers concurrently
```

---

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9+
- Supabase CLI — `brew install supabase/tap/supabase`
- Stripe CLI — `brew install stripe/stripe-cli/stripe` (for webhook testing)

### 1. Install dependencies

```bash
pnpm install
```

### 2. Start Supabase

```bash
pnpm supabase:start
```

This prints your local Supabase URL, anon key, and service role key.

### 3. Configure environment

```bash
cp .env.example .env
```

Fill in the values printed by `supabase start`:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

For Stripe (create a test-mode account at dashboard.stripe.com):

```
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...   # from stripe listen, see below
```

### 4. Reset the database

```bash
pnpm db:reset
```

Runs all migrations and seeds plan entitlements.

### 5. Start Stripe webhook forwarding (separate terminal)

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy the `whsec_...` secret into `.env` as `STRIPE_WEBHOOK_SECRET`.

### 6. Start the dev server

```bash
pnpm dev
```

Open http://localhost:3000

### 7. Start the worker (separate terminal)

```bash
pnpm worker
```

Processes job queue entries (runs drift simulation, generates findings) and drains the notification outbox.

---

## Product Flow

1. **Landing page** — marketing site at `/`
2. **Sign up** — creates a Supabase account, redirects to onboarding
3. **Onboarding (4 steps)**:
   - Step 1: Create an organization (workspace for your team)
   - Step 2: Create a compliance policy — paste policy text or provide a URL
   - Step 3: Create a check — link a policy, name it, set frequency (daily / weekly / monthly)
   - Step 4: Run checks — enqueues jobs for the worker to process
4. **Worker processes jobs** — runs the drift simulator, which uses a deterministic hash of `source_value + day-bucket` to produce findings with `high`, `med`, or `low` severity
5. **Findings page** — lists detected drift; each finding can be marked Resolved
6. **Dashboard** — shows policy count, check count, open findings, high-severity count, recent findings
7. **Billing** — on the free plan, limits are enforced. Click Upgrade → Stripe Checkout → webhook fires → `billing_subscriptions` updated → plan unlocked

---

## Architecture

### Kernel (`packages/kernel`)

The kernel is the SaaS infrastructure layer. Every service accepts a Supabase client as its first argument, making the services framework-agnostic and trivially unit-testable with mock clients.

**`authService`**
- `requireUser(supabase)` — throws `AuthError` if no session
- `getActiveOrgOrThrow(supabase)` — returns `{ user, org, orgId, profile }`; throws if no active org

**`orgService`**
- Create org (calls `create_org()` SECURITY DEFINER RPC, sets `active_org_id`)
- List orgs for a user, switch active org
- Invite member (email + role), accept invite, remove member, change role

**`billingService`**
- `getOrgPlan(supabase, orgId)` — returns `'free'` or `'pro'` from `billing_subscriptions`
- `createCheckoutSession()` — creates a Stripe Checkout session
- `handleWebhookEvent()` — processes `customer.subscription.*` events, upserts `billing_subscriptions`

**`featureService`**
- `resolveEntitlement(supabase, orgId, userId, featureKey)` — three-tier override resolution:
  1. User-level override (`feature_overrides_user`)
  2. Org-level override (`feature_overrides_org`)
  3. Plan entitlement (`plan_entitlements`)
- `checkLimit(supabase, orgId, userId, featureKey, currentCount)` — throws `LimitExceededError` if disabled or at/over limit

**`usageService`** — tracks `usage_events` and aggregates monthly counts via `daily_usage_rollups`

**`auditService`** — appends to `audit_log` via the `insert_audit_log()` SECURITY DEFINER function

**`jobService`** — enqueue/claim/complete/fail pattern on `job_queue`; workers poll and process

**`notificationService`** — outbox pattern: enqueue to `notification_outbox`, drain via worker (currently logs; extend to send email/webhooks)

**`createServiceClient()`** — creates a Supabase client with the service role key; used in webhook handlers, workers, and E2E DB helpers to bypass RLS

### Compliance Module (`packages/module-compliance`)

The domain layer for DriftMon. Follows the same service pattern as the kernel.

- **`policyService`** — CRUD on `compliance_policies`; `count()` used for limit checks
- **`checkService`** — CRUD on `compliance_checks`; `count()` for limits
- **`findingService`** — list, count, resolve findings; `countBySeverity()` for dashboard
- **`reminderService`** — reminder records linked to findings
- **`simulateDrift(sourceValue, dayBucket)`** — pure function; deterministic hash produces realistic-looking drift findings without external calls. Allows the product to be demonstrated end-to-end without real policy scanning infrastructure.

### Frontend (`apps/web`)

**Server Actions** are the mutation layer. Every action follows the same pattern:
```ts
'use server'
const supabase = await createClient()           // session-scoped Supabase client
const { user, orgId } = await getActiveOrgOrThrow(supabase)
const count = await service.count(supabase, orgId)
await featureService.checkLimit(supabase, orgId, user.id, 'feature_key', count)
await service.create(supabase, orgId, user.id, data)
await usageService.trackEvent(...)
revalidatePath('/path')
redirect('/path')
```

**Route protection** is handled in each Server Component: `getActiveOrgOrThrow()` redirects to `/onboarding` on failure; `requireUser()` redirects to `/login`.

**Middleware** (`src/middleware.ts`) refreshes the Supabase session cookie on every request.

---

## Database Design

All tenant data is scoped to `org_id`. Row Level Security policies on every tenant table use helper functions:

```sql
is_org_member(org_id)          -- user is a member of this org
has_org_role(org_id, role)     -- user has exact role
has_any_org_role(org_id, roles) -- user has one of the listed roles
```

Privileged mutations that need to run outside the caller's RLS context use `SECURITY DEFINER` functions. This pattern avoids giving clients elevated privileges while still allowing cross-table writes that RLS would otherwise block (e.g., `create_org()` writes to both `orgs` and `org_members` atomically).

Key tables:
- `user_profiles` — display name, `active_org_id`
- `orgs`, `org_members`, `org_invites`
- `billing_subscriptions`, `plan_entitlements`, `feature_overrides_user`, `feature_overrides_org`
- `audit_log`, `usage_events`, `daily_usage_rollups`
- `job_queue`, `notification_outbox`
- `compliance_policies`, `compliance_checks`, `compliance_findings`, `compliance_reminders`

---

## Plan Limits

Enforced server-side in every Server Action before writes or job enqueues.

| Feature key          | Free | Pro    |
|----------------------|------|--------|
| `max_policies`       | 3    | 100    |
| `max_checks`         | 5    | 500    |
| `max_runs_per_month` | 20   | 10,000 |

Limits can be overridden per-org or per-user via the `feature_overrides_*` tables without changing plan entitlements.

---

## Workers

```bash
pnpm worker:jobs    # Poll job_queue, run drift simulation, write findings
pnpm worker:outbox  # Poll notification_outbox, send notifications (currently logs)
pnpm worker         # Run both concurrently
```

Workers use `createServiceClient()` to bypass RLS. They run as standalone Node.js scripts via `tsx` — no server framework needed.

---

## Testing

### Unit tests

```bash
pnpm test
```

Vitest tests in `packages/**/src/__tests__/`. Currently covers `featureService`:
- Entitlement resolution precedence (user override → org override → plan)
- Limit enforcement at boundary
- Feature-disabled enforcement

Run for a single package:
```bash
pnpm --filter @dnm/kernel test
```

### E2E tests

```bash
# Prerequisites: pnpm supabase:start, .env populated, pnpm install
pnpm test:e2e          # Headless Chromium
pnpm test:e2e:ui       # Interactive Playwright UI
pnpm test:e2e:debug    # Step-through debugger
```

Playwright tests live in `apps/web/e2e/tests/`. Before the suite runs, `global-setup.ts`:
1. Creates a clean test user (`e2e@driftmon.test`) via the Supabase admin API
2. Drives the complete 4-step onboarding via a real browser
3. Saves the authenticated session to `e2e/.auth/user.json`

Tests that need the authenticated user declare `test.use({ storageState: AUTH_STATE_REL })`. The `e2e/helpers/db.ts` module provides direct DB access via the service role client for seeding test data (e.g., inserting a finding to test the resolve flow) without going through the UI.

| Spec | Coverage |
|---|---|
| `auth.spec.ts` | Auth guards, login, invalid credentials, logout |
| `onboarding.spec.ts` | Full 4-step flow with a per-run fresh user |
| `policies.spec.ts` | List existing, create text policy, create URL policy |
| `checks.spec.ts` | List existing, create with frequency select, Run Checks button |
| `findings.spec.ts` | DB-seeded finding, Resolve button, Resolved badge |
| `billing.spec.ts` | FREE badge, upgrade prompt, plan limit values |

---

## Stripe Setup (Local)

1. Install Stripe CLI and run `stripe login`
2. Create a product + price in test mode at dashboard.stripe.com
3. Run `stripe listen --forward-to localhost:3000/api/stripe/webhook`
4. Copy the `whsec_...` secret to `.env` as `STRIPE_WEBHOOK_SECRET`
5. In the app, clicking **Upgrade to Pro** creates a Checkout session. Any Stripe test price maps to the `pro` plan — the webhook handler uses the subscription status, not the price ID.
