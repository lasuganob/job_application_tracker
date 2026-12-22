# Implementation Roadmap: Completing the Job Application Tracker

## Objective

Finish the tracker with the features a personal job application tracker is expected to have, built on the database that already exists. Phase 1 (`IMPLEMENTATION_PLAN.md`) delivered authentication and the protected workspace. This roadmap covers everything after it.

This roadmap sequences work. It does not override the owning documents:

- Product behavior: `docs/domain/business_logic.md`
- Data model and security: `docs/database/schema.md` and `supabase/migrations/`
- Engineering workflow: `IMPLEMENTATION_GUIDELINES.md`
- Presentation and interaction: `UI_UX_STANDARDS.md`
- Architecture and project rules: `AGENTS.md`

Where this roadmap proposes a rule, the rule is not in force until it is approved and written into its owning document.

## Current State (as of 2026-12-21)

**Working**

- Email/password registration, sign-in, email-confirmation callback (`src/app/auth/callback/route.ts`), and sign-out (`src/features/auth/`).
- Session refresh in `src/proxy.ts`; protected `(dashboard)` layout that verifies the user with `auth.getUser()`.
- Validated Supabase environment variables in `src/lib/supabase/server.ts`.
- Theme preference (System/Light/Dark) with pre-hydration initialization in `src/app/layout.tsx`.
- Collapsible sidebar with navigation to Dashboard, Applications, Follow-ups, Companies, Reports, plus an account menu (Profile, Sign out).
- Shared status list and labels (`src/features/applications/application-status.ts`) and `StatusBadge`.
- `src/services/dashboard-service.ts`: per-status counts and five recent applications, with type guards and a distinct `load-failed` result.

**Database (migrations match `schema.md`)**

- Tables: `profiles`, `applications`, `application_activities`, `interviews`, `offers`.
- RLS select/insert/update-own policies on all tables; no delete policies.
- Composite `(application_id, user_id)` foreign keys keep child rows owned by the parent's owner; `previous_application_id` is owner-matched.
- Trigger `sync_application_activity`: any inserted activity raises `applications.last_activity_at`; `application_submitted` sets `applied_at` once.
- Signup trigger creates the profile; `updated_at` triggers on mutable tables.

**Gaps and discrepancies to resolve**

1. The Dashboard page is blank. `dashboard-service.ts` is no longer rendered after the "sidebar, blank pages" commit, but `CHANGELOG.md` still lists dashboard counts and recent applications.
2. Applications, Follow-ups, Companies, Reports, and Profile are title-only placeholders.
3. The sidebar shows a placeholder name and avatar instead of profile data.
4. `.env.local` is tracked in git. It currently holds only public-safe values (URL and publishable key), but `.gitignore` covers only `.env`, so any secret added later would be committed.
5. Design tokens in `globals.css` use system colors (`Canvas`, `ButtonFace`); all status badges render identically. A palette needs owner approval.
6. `business_logic.md` §10 lists decisions as unresolved that `schema.md` and the migrations have since answered (see D1).
7. Status rules can be bypassed. The `applications` update policy allows any `status` value from the CHECK list, so a signed-in user can skip the transition rules by calling the Supabase API directly with their own session (see D2).
8. Child-row updates can change `application_id` to another of the same user's applications; `schema.md` §7 says this must not be possible (see D3).
9. No test runner is configured, but the domain rules require boundary tests (see D9).

## Decision Register

Each decision blocks the phases listed. Record each answer in the owning document before implementing the dependent behavior.

| ID | Decision | Proposed default | Blocks | Owning doc |
|---|---|---|---|---|
| D1 | Reconcile `business_logic.md` §10 with `schema.md`. Schema already defines: re-application = new row linked by `previous_application_id` (§10.1); `employer_response` is the only response activity (§10.2); every activity updates `last_activity_at` (§10.3); timezone = `profiles.timezone`, default `Asia/Manila` (§10.4); interview/offer fields (§10.8); duplicate lookback uses each attempt row's `created_at` (§10.9). | Adopt the schema answers into `business_logic.md`. | 2, 3, 6 | `business_logic.md` |
| D2 | How status changes are made atomic and enforced. A status change plus its `status_changed` activity is two writes. | Add a migration with a `security invoker` Postgres function (for example `change_application_status`) that validates the transition, applies side effects, and inserts the activity in one transaction. Optionally add a `before update` trigger that rejects transitions outside the documented graph. | 2 | `schema.md` + migration |
| D3 | Prevent `user_id` and `application_id` changes on child rows. | Add a migration with a `before update` trigger on `application_activities`, `interviews`, and `offers`. | 3, 4, 5 | `schema.md` + migration |
| D4 | Allowed starting status for a new application. | `wishlist` or `applied`. Creating as `applied` also records an `application_submitted` activity (the trigger sets `applied_at`). | 2 | `business_logic.md` |
| D5 | Which activity types users may log by hand. | Manual: `employer_response`, `follow_up_sent`, `note`. System-generated only: `application_submitted`, `status_changed`, `interview_scheduled`, `interview_completed`. | 3 | `business_logic.md` |
| D6 | Whether activity times may be backdated or set in the future. | Allow past times (users often log late); reject future times beyond a small clock-skew allowance. | 3 | `business_logic.md` |
| D7 | Exact calendar boundary for follow-up and stale indicators. | In the user's `profiles.timezone`: follow-up due when today's local date ≥ local date of `applied_at` + 7 days; stale when today's local date ≥ local date of `last_activity_at` + 21 days. | 6 | `business_logic.md` |
| D8 | Whether a `note` activity should reset the stale clock. The migration currently says yes (every activity counts). | Keep current behavior; revisit only with a migration. | 6 | `business_logic.md` |
| D9 | Test runner. | Approve Vitest as a dev dependency for pure domain logic. Keep RLS checks as SQL or scripted tests against local Supabase. | 2 onward | `IMPLEMENTATION_GUIDELINES.md` |
| D10 | Input validation approach. No schema library is installed. | Hand-written type guards (the pattern in `dashboard-service.ts`), unless Zod is approved. | 2 onward | `AGENTS.md` |
| D11 | Light/Dark palette and status colors. | Owner picks a palette that meets the color families in `UI_UX_STANDARDS.md` §3.3 and WCAG AA contrast. | 1 (visual polish), all UI | `UI_UX_STANDARDS.md` |
| D12 | **Superseded 2026-12-22 by `APPLICATION_DETAILS_PLAN.md` D9 (companies are real records).** Companies page model. There is no companies table. | Derive a read-only view by grouping applications on normalized `company_name` (trim + lowercase, as in the duplicate rule). Otherwise remove the nav item. | 8 | `business_logic.md` |
| D13 | Report metric definitions. | See Phase 9 candidates; none ship until approved. | 9 | `business_logic.md` |
| D14 | Side effects of offer decisions. | On `offer → accepted/declined`, set `decision_at` on the most recent offer if it is empty. | 5 | `business_logic.md` |

Unresolved items that remain unresolved, and therefore stay unimplemented: archiving from statuses other than `wishlist`/`applied`, permanent deletion, and any backward transitions not listed in `business_logic.md` §1.

## Cross-Cutting Rules for Every Phase

- Identity comes from `supabase.auth.getUser()` on the server. Never accept `user_id` from a form. Still filter queries by `user_id`; RLS is the second, independent layer.
- Mutations go through Server Actions in `src/features/<feature>/actions.ts` that validate input, call a service in `src/services/`, and return a discriminated result (`{ ok: true, ... } | { ok: false, fieldErrors?, formError? }`). Revalidate affected paths only after the server confirms success.
- One source of truth for rules: the status list, transition map, active-status set, duplicate normalization, and day thresholds live once in `src/features/applications/` (pure, framework-free functions) and are reused by services and UI.
- Dates: store `timestamptz`; compute calendar days in the user's profile timezone using the built-in `Intl` API (no date library). Show the timezone wherever a time is displayed.
- Read only the columns each view needs. Bound every list with pagination or a limit.
- Every data view has loading, empty, no-results, and error states. Failed reads never show as zero.
- No hard delete anywhere in the UI. There are no delete policies, and deletion is unresolved.
- Generate database types with `npx supabase gen types typescript --local > src/types/database.ts` (CLI already installed) and type the Supabase clients with it, replacing hand-written row shapes where practical.
- Each phase ends with `npm run lint`, `npx tsc --noEmit`, `npm run build`, tests once D9 is approved, the `UI_UX_STANDARDS.md` §13 checklist, and an Unreleased entry in `CHANGELOG.md`. Report only checks actually run.

## Phase 0: Foundation and Housekeeping

**Goal:** a stable base before feature work.

1. Fix repository hygiene: add `.env*.local` (or `.env*` with an exception for `.env.example`) to `.gitignore` and stop tracking `.env.local` with `git rm --cached .env.local`. The file stays on disk.
2. Resolve D1 and record the answers in `business_logic.md`.
3. Approve and install the test runner (D9); add a `test` script.
4. Generate `src/types/database.ts` and type `createClient()` in `src/lib/supabase/server.ts` and `client.ts`.
5. Apply the approved palette (D11) in `globals.css` for both themes, including distinct status-badge colors.
6. Build only the shared primitives the next phases need, under `src/components/ui/`: Button (variants plus pending), field components (Input, Textarea, Select with label/description/error wiring), Dialog/ConfirmDialog (focus trap, Escape, focus return), EmptyState, ErrorState, Skeleton, Pagination. Use native elements; no UI library.
7. Add route-level `error.tsx` and `not-found.tsx` under `(dashboard)`.

**Done when:** `.env.local` is untracked, the type-check runs against generated types, and the primitives render correctly in both themes.

## Phase 1 Completion: Dashboard and Real Identity

**Goal:** close the gaps left by Phase 1.

1. Render `loadDashboardData` on `/` again: status counts, an "Active" total limited to `wishlist`, `applied`, `interview`, `offer`, and recent applications linking to their detail pages once Phase 2 exists.
2. Replace the per-status count queries (nine round-trips) with one query on `status` for the user's rows, counted on the server. Alternatively, keep nine queries but justify them.
3. Load the profile in the `(dashboard)` layout and pass `full_name` (falling back to the email) and initials to the sidebar instead of placeholder identity.
4. Keep the existing sign-out error message.

**Done when:** the dashboard matches the existing `CHANGELOG.md` entry and the sidebar shows the real account.

## Phase 2: Applications (Core)

**Goal:** the user can record, find, view, edit, and progress applications. This is the heart of the app.

**Blocked by:** D1, D2, D4, D9, D10.

### Domain module: `src/features/applications/`

- `transitions.ts`: transition map exactly as in `business_logic.md` §1, plus `canTransition(from, to)` and `allowedNextStatuses(status)`. Re-application targets (`rejected`, `ghosted`, `archived` → `applied`) are a separate operation (re-apply), not an in-place status edit.
- `duplicates.ts`: `normalizeCompany` (trim + lowercase), `normalizeRole` (trim; plus lowercase per `business_logic.md` §4; note that `schema.md` §6 says role titles are only trimmed, so reconcile this in D1), active-status set, and the 30-day rolling window.
- Input validators for create and edit: required, trimmed, non-blank `company_name` and `role_title`, with sensible maximum lengths.

### Services: `src/services/application-service.ts`

- `listApplications(userId, { q, status[], sort, page })`: search on company or role (case-insensitive `ilike` with escaped wildcards), filter by status, sort by `created_at`, `last_activity_at`, or `company_name`, with a fixed page size and an exact count.
- `getApplication(userId, id)`: the row, its previous attempt (if any), and whether a later attempt exists. Return not-found for missing or foreign IDs, and render `notFound()` for them.
- `findPotentialDuplicates(userId, company, role)`: same user, active statuses, `created_at` within the last 30 days, normalized match.
- `createApplication(userId, input, { confirmDuplicate })`: run the duplicate check first. If matches exist and the user has not confirmed, return them without writing. If created as `applied`, insert the `application_submitted` activity in the same server operation (or via the D2 function).
- `updateApplicationDetails(userId, id, { company_name, role_title })`: edits only these fields; never `status`, `applied_at`, or ownership.
- `changeStatus(userId, id, toStatus)`: validate with `canTransition`, enforce `applied_at` before leaving `applied`, then call the D2 function so the status update and `status_changed` activity commit together.
- `archiveApplication`: a `changeStatus` to `archived`, allowed only from `wishlist` or `applied`.
- `reapply(userId, previousId)`: only from `rejected`, `ghosted`, `archived`. Inserts a new row with `previous_application_id`, the same company and role, status `applied`, and an `application_submitted` activity. Leaves the previous attempt and its history unchanged. Runs the duplicate check like a create.

### Routes and UI

- `/applications`: list with search, status filter, and sort kept in the URL (no sensitive data in it); result count; pagination. Use a table on wide screens and stacked cards on narrow screens (no page-wide horizontal scroll). Every row has a real link to its detail page. Empty states: first use (with "Add application") and no matches (with "Clear filters").
- `/applications/new`: create form with fields for company, role, and starting status (per D4). A duplicate warning lists the matching applications with links and requires an explicit "Create anyway" confirmation, preserving everything the user typed.
- `/applications/[id]`: header with company, role, `StatusBadge`, and applied and last-activity dates in the user's timezone. Status actions show only the allowed next statuses, and each needs confirmation. Show Archive and Re-apply only when valid. "Attempt history" links to previous and next attempts.
- `/applications/[id]/edit`: edit company and role, with a warning about unsaved changes.
- No optimistic updates for status changes. Show the pending state, then a success message after the server confirms.

### Tests

- Every allowed transition and every disallowed one (the full 9×9 matrix); `wishlist` → `interview`/`offer` rejected; `applied` → later stage without `applied_at` rejected.
- Duplicate checks: normalization cases; active versus inactive statuses; the 30-day boundary at 29, 30, and 31 days; another user's rows never match; the confirm path.
- Re-apply: allowed only from the three statuses, the previous attempt is unchanged, and the link is set.
- Validation: blank or whitespace-only values, values that are too long, unknown statuses.
- Authorization: another user's application ID returns not-found for read, edit, status change, and re-apply.

## Phase 3: Activity Timeline

**Goal:** a readable history of each application, and the employer-response signal that follow-ups need.

**Blocked by:** D1, D3, D5, D6.

- Service `activity-service.ts`: `listActivities(userId, applicationId, page)` newest first by `occurred_at`; `logActivity(userId, applicationId, { type, description, occurred_at })` limited to the manual types from D5, after confirming the parent application belongs to the user.
- UI on `/applications/[id]`: a "Log activity" form (type, optional description, occurred-at defaulting to now and shown in the profile timezone) and a chronological timeline with human-readable labels for each `activity_type`. System-generated entries are labeled as such.
- Editing activities: only `description` on `note` entries, or none at all; decide this as part of D5. No deletion.
- Tests: manual types accepted and system types rejected; foreign application rejected; `last_activity_at` rises and is never lowered by a backdated entry (trigger behavior); `applied_at` set once.

## Phase 4: Interviews

**Goal:** schedule and track interview rounds.

**Blocked by:** D3.

- Service `interview-service.ts`: list by application, ordered by `scheduled_at`; create; update details and outcome (`scheduled`, `completed`, `cancelled`, `no_show`); list upcoming interviews across all applications (`outcome = 'scheduled'`, `scheduled_at >= now`, with a limit).
- Creating an interview inserts an `interview_scheduled` activity; marking it completed inserts `interview_completed`. Creating an interview does **not** change the application's status. Moving to `interview` remains an explicit status change, which the UI may suggest.
- Validate `meeting_url` as an `http`/`https` URL; render it with `rel="noopener noreferrer"`. Show the time with its timezone.
- No delete. Use the `cancelled` outcome.
- UI: an "Interviews" section on the application detail page, with an add/edit form (dialog or sub-page).
- Tests: outcome validation, URL validation, foreign application rejected, activity side effects.

## Phase 5: Offers

**Goal:** record offer details and the accept/decline decision.

**Blocked by:** D3, D14.

- Service `offer-service.ts`: list by application, create, update. Validate non-negative amounts, `currency` as three uppercase letters (ISO 4217 format), `compensation_period` from the allowed list, and `expires_at` ≥ `offered_at` when both are present.
- Accept/Decline runs through `changeStatus` (`offer` → `accepted` or `declined`) plus the D14 side effect. Recording an offer does not change status automatically.
- UI: an "Offers" section on the detail page. Show compensation with explicit currency and period; never convert currencies. Show a missing value as "Not provided", never as 0. Show expiry prominently when it is in the future.
- Tests: numeric and currency validation, the period list, date ordering, decision transitions only from `offer`.

## Phase 6: Follow-ups and Stale Applications

**Goal:** tell the user what needs attention. These are indicators only; nothing changes status automatically.

**Blocked by:** D1, D7, D8.

- Pure functions in `src/features/applications/reminders.ts`: `isFollowUpDue(app, hasEmployerResponse, timezone, now)` and `isStale(app, timezone, now)`, using the D7 boundaries and taking `now` as a parameter for testing.
- Service: fetch `applied` applications that have an `applied_at`, plus the set of those IDs with an `employer_response` activity, and compute due items on the server. Separately fetch `applied`/`interview` applications for staleness. Bound both queries. If the volume becomes a problem, propose a SQL view or function in a migration.
- `/follow-ups`: two labeled sections, "Follow-up due" and "No activity in 21+ days", each showing days overdue and quick actions that reuse existing operations. Actions: "Log follow-up sent" and "Log employer response" (Phase 3), and for stale items "Mark as ghosted" (only where the transition is allowed, with confirmation). Text labels accompany any color.
- Tests: day 6, 7, and 8 for follow-ups; day 20, 21, and 22 for staleness; a timezone boundary near local midnight; an employer response suppresses the follow-up; a `follow_up_sent` activity does not suppress it; non-eligible statuses are excluded.

## Phase 7: Dashboard Overview (Full)

**Goal:** the landing page summarizes everything above.

- Add these to the Phase 1 overview, each as a scoped section with its own loading and error state so one failure doesn't blank the page:
  - Follow-ups due count, linking to `/follow-ups`
  - Stale count
  - Next five upcoming interviews
  - Offers awaiting a decision (status `offer`), with expiry dates
- Label every metric with its scope. No charts unless approved with text equivalents.

## Phase 8: Companies

**Superseded** by `APPLICATION_DETAILS_PLAN.md` Phase 3 (companies are real, editable records; see `business_logic.md` §12). The original read-only plan below is kept for history only.

**Blocked by:** D12.

- If approved: `/companies` lists companies derived from the user's applications (grouped by normalized name, showing the most recent display spelling), with the number of attempts and the latest status. `/companies/[name]` (URL-encoded) lists every attempt at that company. Read-only.
- If not approved: remove the nav item and page.

## Phase 9: Reports

**Blocked by:** D13. Nothing ships until each metric is defined in `business_logic.md`.

Candidate metrics for owner review, each over a selectable date range based on `applied_at`:

- Applications submitted per week or month.
- Current pipeline: count by status (already available).
- Response rate: submitted applications with at least one `employer_response` ÷ submitted applications.
- Interview rate: submitted applications that reached `interview` (by `status_changed` history or interview rows; choose one) ÷ submitted.
- Offer rate and outcome split (accepted, declined, rejected, ghosted).

If charts are approved, every chart needs a text or table equivalent and a stated date range. Charts must not add any dependency unless it is approved.

## Phase 10: Profile and Account

- `/profile`: edit `full_name` and `timezone`. Validate the timezone against `Intl.supportedValuesOf('timeZone')` on the server, and warn that changing it shifts follow-up and stale calculations. Show the email (read-only). Avatar upload needs Supabase Storage and is out of scope; show initials.
- Password reset: "Forgot password" on sign-in sends `resetPasswordForEmail` with a safe redirect; the reset route lets the user set a new password. Responses must not reveal whether an email exists.
- Change password while signed in (`auth.updateUser`).
- Tests: timezone validation, a profile update affects only the user's own row, reset flow does not reveal which emails are registered.

## Phase 11: Hardening and Release Readiness

- RLS verification against local Supabase with two users: cross-user select, update, and insert on every table, including child rows that point at another user's application, and the D2/D3 functions and triggers.
- Full `UI_UX_STANDARDS.md` §13 pass: 320, 375, 768, 1024, 1440 px and 200% zoom; keyboard-only flows; screen-reader check of create, status change, and duplicate confirmation; reduced motion; both themes.
- Error handling review: no raw Supabase or SQL messages reach the UI; server logs carry no tokens.
- Performance: confirm every list is bounded and every query uses an existing index (`schema.md` §6).
- Documentation: `README.md` setup (env, local Supabase, type generation, tests), `CHANGELOG.md`, and an updated `schema.md` for any approved migrations.
- Hosted migrations from D2/D3: dry-run with `npx supabase db push --dry-run --remote`, show the SQL, and apply only after explicit approval.

## Recommended Order

```text
Phase 0 → Phase 1 completion → Phase 2 → Phase 3 → Phase 6 → Phase 4 → Phase 5 → Phase 7 → Phase 10 → Phase 8 → Phase 9 → Phase 11
```

Follow-ups (Phase 6) come right after activities because they depend only on applications and employer-response activities, and they are the tracker's main day-to-day value. Companies and Reports come last because they depend on owner definitions.

## Explicitly Out of Scope

These are features beyond the standard tracker, or ones that need schema or infrastructure this roadmap does not assume. Each needs separate approval, and usually a migration:

- New application fields (job posting URL, location, salary expectation, source, job description), contacts/recruiters, tags, attachments or resume storage, and avatar upload.
- Email or push notifications and calendar sync for reminders.
- CSV import/export, Kanban drag-and-drop board, browser extension or job-board scraping.
- Account deletion (requires a service-role server operation) and permanent deletion of records.
- Archiving from other statuses, backward transitions, or automatic ghosting.
