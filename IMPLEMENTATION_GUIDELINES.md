# Implementation Guidelines

## 1. Purpose
This document describes how to plan, implement, test and review changes. Use it with:
- `AGENTS.md` — project-wide instructions and architecture.
- `docs/domain/business_logic.md` — expected product behavior.
- `docs/database/schema.md` — intended data model.
- `supabase/migrations/` — applied schema history.

Avoid duplicating long rules across documents; keep each rule in its owning document.

## 2. Incremental Development
- Implement one coherent feature or task at a time.
- Inspect existing code and patterns before editing.
- Prefer small, reviewable changes.
- Avoid unrelated refactors, premature abstractions and unnecessary dependencies.
- Do not scaffold future features without a current need.
- Preserve existing behavior unless the task explicitly changes it.
- For broad tasks, propose a sequence of manageable steps and work incrementally.

## 3. Feature Workflow
1. **Understand:** read relevant requirements and inspect current implementation.
2. **Clarify:** identify missing product, schema, security or UX decisions. Ask before inventing consequential behavior.
3. **Plan:** identify affected files/layers and required tests.
4. **Data model:** determine whether a schema change is needed; prepare a migration when it is.
5. **Domain operation:** implement shared rules in a trusted server-side domain/service layer.
6. **Validation/security:** validate inputs and enforce ownership before writes.
7. **UI:** implement the smallest usable interface consistent with existing patterns.
8. **Test:** cover expected behavior, edge cases, invalid inputs and authorization.
9. **Verify:** run checks and review the diff.
10. **Document:** update domain/schema/engineering docs and changelog as appropriate.

Do not proceed by guessing when a requirement is listed as unresolved.

## 4. Next.js and React
- Use App Router conventions.
- Prefer Server Components for pages and read-only rendering.
- Use Client Components only for interactivity, browser APIs or client-only state.
- Keep route components focused on composition.
- Keep feature-specific UI and logic in `src/features/<feature>/` when useful.
- Use Route Handlers or Server Actions when appropriate; do not add API layers without need.
- Provide loading, empty, success and error states for data-driven flows.
- Keep complex data access and domain decisions out of presentation components.

## 5. TypeScript and Validation
- Maintain `strict: true`.
- Avoid `any`; prefer explicit types, generics, discriminated unions, or `unknown` with narrowing.
- Avoid unsafe assertions unless justified and validated.
- Validate untrusted inputs at server boundaries.
- Reuse validation schemas where appropriate.
- Treat browser-submitted values as untrusted.
- Keep database types aligned with the actual schema and generated Supabase types where practical.

## 6. Supabase and Security
- Use the correct Supabase client for each execution context.
- Use `@supabase/ssr` patterns for Next.js server-side auth.
- Never expose service-role credentials to the browser.
- Enable RLS on all user-owned tables.
- Derive the acting user from the authenticated server session, not a client-provided `user_id`.
- Verify ownership for related/child records.
- Handle Supabase errors explicitly; do not silently swallow failed operations.
- Fetch only the data needed.
- UI hiding and client-side filtering are not security controls.

## 7. Domain Logic Placement
- Centralize shared business rules in an appropriate domain/service layer.
- UI may display rule results but must not be the only enforcement point.
- Validate status transitions on the server.
- Calculate follow-up and stale indicators consistently.
- Scope duplicate detection to the authenticated user and preserve warn-and-confirm behavior.
- Avoid duplicating status lists, transition maps and date thresholds.
- Test all rules and their boundaries.
- Update `docs/domain/business_logic.md` whenever approved product behavior changes.

## 8. Migration Safety
All schema changes must be represented by SQL migrations in `supabase/migrations/`.

Example hosted workflow:
```bash
npx supabase migration new descriptive_migration_name
# Edit and review the generated SQL.
npx supabase db push --dry-run --remote
# Obtain explicit approval before applying:
npx supabase db push --remote
```

Safeguards:
- Confirm the CLI is linked to the intended Supabase project.
- A migration file is not applied merely because it exists.
- Dry-run previews pending changes; it does not apply them.
- Never run `db push --remote` without explicit user approval.
- Show SQL and explain destructive/data-changing operations before requesting approval.
- Never drop or rewrite hosted data without explicit approval and a recovery plan.
- If tables were created manually in the Dashboard, inspect and reconcile remote schema/history before creating or applying an initial migration.
- Do not mix untracked Dashboard schema edits with migration-managed changes.
- Update `docs/database/schema.md` after approved changes.

The Dashboard remains useful for inspecting data, users, logs and settings.

## 9. Testing
The test runner is Vitest (`npm test`). Tests live next to the code as `*.test.ts` and cover pure domain logic and validators. Database rules (RLS, triggers, functions) are verified against a local Supabase stack or with scripted SQL checks. Do not introduce another testing framework without a clear reason.

Prioritize tests for:
- Every allowed and disallowed status transition.
- Wishlist-to-interview/offer restriction and applied-date invariant.
- Re-application/history behavior once its model is decided.
- Follow-up calculation at 6, 7 and 8 calendar days.
- Stale calculation around the 21-day boundary.
- Duplicate matching, normalization, lookback boundary and active/inactive statuses.
- Employer-response activity classification once finalized.
- Missing/malformed inputs and invalid values.
- Unauthenticated access and cross-user read/write attempts.
- Child records linked to another user's application.
- UI loading, empty, success and error states.
- Duplicate warning and explicit confirmation.

## 10. Code Quality and UX
- Prefer readable code over clever abstractions.
- Keep components and functions focused.
- Use domain-accurate names.
- Avoid hidden side effects and handle async errors deliberately.
- Use semantic HTML, labels, keyboard interaction and visible focus states.
- Keep layouts usable on mobile and desktop.
- Follow existing visual conventions unless the task explicitly calls for a redesign.

## 11. Verification and Completion
Run relevant commands available in `package.json`, typically:
```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```
Run tests when configured. Review the final diff and confirm:
- No secrets or environment values were committed.
- No unrelated files were changed.
- Documentation reflects implemented behavior.
- Checks are reported accurately.

State which checks ran, whether they passed, which were not run, and any remaining limitations. Never claim a test, build, migration preview or database operation succeeded unless it actually did.

## 12. Environment and Secrets
- Keep local secrets in ignored environment files.
- Maintain `.env.example` with variable names and safe placeholders only.
- Keep privileged keys server-only.
- Validate required environment variables at the integration boundary.
- Never print credentials or tokens in logs, errors, screenshots or documentation.

## 13. Documentation and Changelog
- Domain behavior changes: `docs/domain/business_logic.md`.
- Schema changes: migration files and `docs/database/schema.md`.
- Architecture/project-wide conventions: `AGENTS.md`.
- Engineering workflow: this document.
- Major user-visible features/fixes: `CHANGELOG.md`, if maintained.
- Setup or usage changes: `README.md`.
