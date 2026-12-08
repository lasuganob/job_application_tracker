# Phase 1 Plan: Authentication & Dashboard Feature

## Objective

Replace the static home page with a secure, responsive, accessible signed-in dashboard and the minimum authentication flow needed to reach it. The dashboard is a read-only overview in this phase. Do not add application lifecycle mutations or infer unresolved business behavior.

## Current State

- `src/app/page.tsx` is a placeholder; there are no authentication pages, protected route layout, dashboard UI, or dashboard data service.
- `src/lib/supabase/server.ts` and `client.ts` already create session-aware Supabase clients using `@supabase/ssr` and the publishable key, but required environment values use unchecked non-null assertions.
- Migration files describe profiles and application-related tables with RLS. Verify local availability and schema alignment before wiring reads. Do not apply hosted migrations in this phase.
- `package.json` has `lint` and `build` scripts; there is no configured test runner.
- `UI_UX_STANDARDS.md` requires System/Light/Dark themes, semantic tokens, mobile-first responsive behavior, accessible focus and labels, clear loading/empty/error states, and no unapproved UI dependencies, fonts, icon sets, or global styling conventions.

## Scope and Guardrails

- Authentication: email/password registration, sign-in, and sign-out. Do not add password reset or profile editing speculatively.
- Dashboard: read-only status summary and recent applications, with explicit status labels. Do not add create/edit/status/archive/re-apply/delete actions.
- Use the authenticated server session as the identity source. Never accept `user_id` from form or browser state, and never expose service-role credentials.
- Keep data reads behind the session-bound server Supabase client and let RLS remain an independent enforcement layer. Handle errors distinctly from zero records.
- Use only statuses and definitions in `docs/domain/business_logic.md`. Do not implement follow-up/stale indicators until unresolved timezone and activity semantics are approved and documented. Do not calculate additional analytics without documented definitions.
- Preserve user input on recoverable auth errors. Validate credentials on the server; client validation is supplemental.
- Reuse defined design tokens/components if present. Do not introduce a UI library, font, icon package, or broad global CSS convention without approval.
- No schema, migration, business-rule, or unrelated page changes are in scope.

## Implementation Sequence

### 1. Confirm route and registration behavior

- Use `/` as the dashboard after sign-in and place auth pages under an `(auth)` route group; protect dashboard routing with a `(dashboard)` group.
- For unauthenticated requests to `/`, redirect to `/sign-in`; for authenticated requests to `/sign-in`, redirect to `/`.
- Implement email/password registration, sign-in, and sign-out using Supabase Auth. Registration must use Auth; never create an application-owned credentials table or copy passwords/provider credentials into `public` tables.
- On successful registration, rely on the database signup trigger to create the profile. Do not insert a profile from the browser. Handle the configured email-confirmation outcome explicitly: if confirmation is required, show a clear confirmation-pending state; if Supabase returns an authenticated session, route to the dashboard.
- Keep registration fields to the minimum needed (email and password, plus confirmation if desired for UX). Do not assume that full name or avatar is required; the profile schema allows these fields to be null.
- For unauthenticated requests to `/`, redirect to `/sign-in`; for authenticated requests to `/sign-in` or `/register`, redirect to `/`. Link sign-in and registration pages to each other.
- Use safe redirect destinations so user-controlled `next` values cannot create open redirects.

### 2. Harden and connect Supabase session handling

- Inspect the installed Next.js version's relevant local App Router guidance before code changes, as required by `AGENTS.md`.
- Validate `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` at the integration boundary with actionable server-side errors; keep the service-role key out of client code.
- Ensure cookie reads/writes and session refresh follow installed `@supabase/ssr` and Next.js conventions. Add only the minimal proxy/session-refresh mechanism those conventions require.
- Read the authenticated user on the server for protected routes. Do not trust browser-maintained auth state for access decisions.

### 3. Build the dashboard shell and overview

- Compose a responsive dashboard shell with semantic header, navigation, main landmark, page title, account identity when available, and clearly labeled sign-out control.
- Build dashboard-specific presentation under `src/features/dashboard/`; keep route composition in `src/app/`, shared layout UI under `src/components/layout/`, Supabase integration in `src/lib/supabase/`, and data access in a small service only if useful.
- Query only fields needed for a bounded recent-applications list and status counts, using the authenticated server client. Do not fetch full activity/interview/offer histories for these summaries.
- Label metrics with their actual scope. Define the active count as `wishlist`, `applied`, `interview`, and `offer` (the domain's active statuses for duplicate detection); keep other statuses separate and archived clearly distinguished if shown. Do not call an unspecified total “active.”
- Use the shared status badge mapping from `UI_UX_STANDARDS.md`: text labels are mandatory and color is supplemental. Keep badges visually distinct from action buttons.
- The first-use empty state should explain that no applications are tracked and may direct the user to the future applications workflow, but must not show a nonfunctional “Add” action.

### 4. Apply design and accessibility standards

- Define semantic CSS variables for documented tokens in Light and Dark themes; default to System and persist the local preference. Use SSR-compatible theme initialization to avoid flashes and hydration mismatches, and respond to OS preference changes while System is selected.
- Reuse existing styling primitives. Use semantic headings, landmarks, table/list structure, visible focus, persistent labels, adequate contrast, touch targets, and text alongside status colors.
- Make layout mobile-first and prevent page-wide horizontal scrolling. Preserve essential navigation/actions at 320px through desktop widths and at 200% zoom.
- Support reduced motion. Hide decorative skeletons from assistive technology while exposing an accessible loading message.
- Do not introduce charts; no chart-specific metric definitions exist.

### 5. Handle all view states

- Loading: add a page-level or scoped Next.js loading boundary with skeletons matching overview geometry and `aria-busy` where appropriate.
- Empty: distinguish no applications from a failed query; explain the state and give only a valid next step.
- Error: show plain-language, actionable recovery with retry when safe. Do not reveal SQL, stack traces, tokens, or raw Supabase errors.
- Auth forms: associate validation/errors with fields, focus the first invalid field or error summary, preserve email on failure, and prevent duplicate submissions with a pending state. Registration must communicate confirmation-pending versus signed-in outcomes clearly.
- Sign-out: provide pending/success/error feedback and return to sign-in only after the server confirms completion.

### 6. Verify and review

- Check System, Light, and Dark themes, including OS changes and reload persistence; check for hydration/theme flashes.
- Review 320, 375, 768, 1024, and 1440px widths and 200% zoom. Check keyboard-only navigation, visible focus, form labels/errors, contrast, reduced motion, and critical screen-reader announcements.
- Verify unauthenticated access redirects to sign-in and authenticated access reaches the dashboard. When local Supabase is available, verify reads are isolated across two users and RLS denies cross-user access.
- Verify empty data and query failure render distinct states. Do not represent failed or incomplete reads as zero counts.
- Run available project checks (`npm run lint`, `npx tsc --noEmit`, `npm run build`) and report only checks actually completed. Add tests using an existing runner if configured; do not add a framework solely for this phase without a clear need.
- Review the diff for secrets, browser-trusted ownership, unscoped reads, unauthorized dependencies/global styles, and changes outside the requested feature. Add an Unreleased entry to `CHANGELOG.md` only if that file is maintained.

## Likely File Scope

Create files only as implementation needs them; no empty placeholders:

```text
src/app/(auth)/sign-in/page.tsx
src/app/(auth)/sign-in/actions.ts
src/app/(auth)/register/page.tsx
src/app/(auth)/register/actions.ts
src/app/(dashboard)/layout.tsx
src/app/(dashboard)/page.tsx
src/app/(dashboard)/loading.tsx
src/components/layout/dashboard-shell.tsx
src/features/auth/...
src/features/dashboard/...
src/services/dashboard-service.ts
src/lib/supabase/server.ts
src/lib/supabase/client.ts
src/app/globals.css
```

Actual file names and any session proxy file must follow installed Next.js and Supabase SSR guidance. Add or change files only when necessary for this phase.

## Explicitly Deferred

- Password reset, profile settings, and onboarding beyond the minimum registration flow.
- Application CRUD, status changes, archiving, re-application, duplicate detection/confirmation, activity writes, interview management, and offer decisions.
- Follow-up and stale indicators until timezone boundaries and activity semantics are reconciled between `business_logic.md` and `schema.md`/migrations.
- Activity feed, upcoming interviews, compensation summaries, charts, and metrics not needed for the first overview or whose definitions are not agreed.
- Hosted database changes, migrations, and deployment.
