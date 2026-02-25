# Compliance Drift Monitor

Multi-tenant SaaS built on a reusable Kernel. Monitors compliance policies against baselines and detects configuration drift.

## Stack

- **Next.js 15** App Router + Server Actions
- **Supabase** (local via CLI) — auth, database, RLS
- **Stripe** — billing, subscriptions
- **Shadcn UI** + Tailwind CSS
- **TypeScript strict** throughout
- **pnpm workspaces** monorepo

## Repo Structure

```
apps/web              Next.js frontend
packages/kernel       Multi-tenant kernel (auth, orgs, billing, features, usage, audit, jobs)
packages/module-compliance  Compliance drift monitor module
supabase/             Migrations, seed, config
scripts/              Worker scripts
```

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9+
- Supabase CLI (`brew install supabase/tap/supabase`)
- Stripe CLI (`brew install stripe/stripe-cli/stripe`) — for webhook testing

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Start Supabase to get your local keys:

```bash
pnpm supabase:start
```

This prints your local Supabase URL, anon key, and service role key. Paste them into `.env`:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key-from-supabase-start>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key-from-supabase-start>
```

For Stripe, create a test-mode account at https://dashboard.stripe.com and add:

```
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...  (from stripe listen below)
```

### 3. Reset database (runs migrations + seed)

```bash
pnpm db:reset
```

### 4. Start Stripe webhook forwarding

In a separate terminal:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy the webhook signing secret (`whsec_...`) into your `.env` as `STRIPE_WEBHOOK_SECRET`.

### 5. Start the dev server

```bash
pnpm dev
```

Open http://localhost:3000

### 6. Start the worker (separate terminal)

```bash
pnpm worker
```

This processes job queue entries (compliance check runs) and drains the notification outbox.

## Full Flow

1. Open http://localhost:3000 — landing page
2. Click **Get Started** → create account
3. **Onboarding step 1**: Create organization
4. **Onboarding step 2**: Create your first compliance policy (text or URL source)
5. **Onboarding step 3**: Create a check (daily/weekly/monthly)
6. **Onboarding step 4**: Run checks → enqueues jobs
7. Worker processes jobs → generates findings (deterministic drift simulation)
8. View **Findings** page → resolve findings
9. Go to **Billing** → click **Upgrade to Pro** → Stripe checkout
10. Webhook fires → subscription updates → limits lifted

## Plan Limits

| Feature          | Free | Pro    |
|------------------|------|--------|
| Policies         | 3    | 100    |
| Checks           | 5    | 500    |
| Runs / month     | 20   | 10,000 |

Limits are enforced server-side via `featureService.checkLimit()` before every write/enqueue.

## Workers

```bash
pnpm worker:jobs    # Process job queue (drift simulation)
pnpm worker:outbox  # Drain notification outbox (logs by default)
pnpm worker         # Run both
```

## Tests

```bash
pnpm test
```

Tests cover:
- Entitlement resolution precedence (user > org > plan)
- Free plan limit enforcement
- Feature disabled enforcement

## Architecture

### Kernel (packages/kernel)

Reusable multi-tenant infrastructure:

- **authService** — `requireUser()`, `getActiveOrgOrThrow()`
- **orgService** — create, list, switch, invite, accept, remove, change role
- **billingService** — plan lookup, Stripe checkout, webhook handling
- **featureService** — entitlement resolution (user > org > plan), limit checks
- **usageService** — event tracking, monthly counts, daily rollups
- **auditService** — append-only audit log
- **jobService** — enqueue/claim/complete/fail
- **notificationService** — outbox enqueue and drain

All services accept a Supabase client parameter — framework-agnostic, testable.

### Database

- All tenant tables have `org_id` + RLS
- Helper functions: `is_org_member()`, `has_org_role()`, `has_any_org_role()`
- Privileged functions (SECURITY DEFINER): `insert_audit_log()`, `insert_usage_event()`, `create_org()`, `create_org_invite()`, `accept_org_invite()`
- Every mutation writes audit_log + usage_event

### Module (packages/module-compliance)

- Compliance policies, checks, findings, reminders
- Deterministic drift simulator (hash of source_value + day bucket)
- Services: policyService, checkService, findingService, reminderService

## Stripe Setup (Local)

1. Install Stripe CLI
2. `stripe login`
3. Create a product + price in test mode dashboard
4. `stripe listen --forward-to localhost:3000/api/stripe/webhook`
5. Copy `whsec_...` to `.env`
6. In the app, the upgrade button sends a checkout request. Any Stripe price maps to the "pro" plan.
