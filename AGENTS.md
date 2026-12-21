# AGENTS.md

## Project Overview
A personal job application tracker built with Next.js App Router, React, strict TypeScript, Tailwind CSS, and Supabase (Auth + PostgreSQL). It helps an authenticated user track opportunities, applications, follow-ups, activity, interviews, and offers.

## Documentation Ownership
Read the relevant documents before making changes:
- `docs/domain/business_logic.md`: product behavior (WHAT).
- `docs/database/schema.md`: intended data model and security expectations.
- `IMPLEMENTATION_GUIDELINES.md`: engineering workflow (HOW).
- `supabase/migrations/`: executable, version-controlled schema history.

Migrations are authoritative for schema changes actually applied. If code, docs, and migrations conflict, identify the discrepancy; do not silently choose a behavior or perform a risky change.

## Stack
- Next.js App Router (`src/app/`)
- React
- TypeScript (`strict: true`; avoid `any`)
- Tailwind CSS
- Supabase PostgreSQL and Auth
- `@supabase/ssr` for Next.js server-side auth/client patterns; browser client for client-side interactions

## Intended Project Structure
Create folders as features need them; do not create empty placeholders.

```text
src/
├── app/
│   ├── (auth)/
│   ├── (dashboard)/
│   ├── api/
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── ui/
│   ├── layout/
│   └── shared/
├── features/
│   ├── applications/
│   ├── interviews/
│   ├── offers/
│   └── dashboard/
├── lib/
│   ├── supabase/
│   └── utils/
├── services/
├── types/
└── constants/
```

Responsibility boundaries:
- `app/`: routing, layouts, route-level composition and boundaries.
- `components/`: reusable presentation not owned by one feature.
- `features/`: feature-specific components, hooks, schemas, types and utilities.
- `services/`: application operations, domain orchestration and data access.
- `lib/`: infrastructure integrations and shared technical utilities.
- `types/`: genuinely shared types.
- `constants/`: app-wide constants.

Prefer Server Components. Add `'use client'` only for browser APIs, interactive state, or client-only behavior.

## Core Rules
- Follow `IMPLEMENTATION_GUIDELINES.md` for planning, implementation and verification.
- Follow `docs/domain/business_logic.md` for lifecycle and domain behavior.
- Follow `docs/database/schema.md` and the migration workflow for database changes.
- Enable and enforce RLS on every user-owned table.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` or privileged secrets to browser code.
- Derive the acting user from the authenticated session on the server; never trust client-supplied ownership.
- Validate all untrusted form, Server Action and Route Handler inputs on the server, using hand-written validators and type guards (no schema library is installed). Feature validators live in `src/features/<feature>/validation.ts`; shared helpers in `src/lib/utils/form-data.ts`.
- Do not rely on UI restrictions as the only business-rule or authorization enforcement.
- Keep business decisions out of presentation components and avoid duplicating rules.
- Avoid unnecessary dependencies, abstractions, and unrelated refactors.

## Business Logic Compliance
Before changing statuses, transitions, follow-up calculations, stale indicators, duplicate detection, activity, interviews, offers, or archiving:
1. Read `docs/domain/business_logic.md`.
2. Identify the rules affected.
3. Enforce consequential rules in trusted server-side operations.
4. Add or update tests for normal, boundary and invalid cases.
5. Update the domain document when an approved product rule changes.

Do not invent transitions, date semantics, duplicate matching rules, or behavior for unresolved decisions. Ask for clarification where necessary.

## Supabase Migration Workflow
All intentional schema changes must be represented in `supabase/migrations/`.
- Create and manage migrations with the Supabase CLI.
- A migration file does nothing until applied.
- Review SQL before applying, especially destructive operations, data transformations, constraints and RLS.
- Preview hosted changes with `npx supabase db push --dry-run --remote`.
- Never apply hosted migrations automatically.
- Show the SQL/change summary and obtain explicit user approval before `npx supabase db push --remote`.
- Never drop tables, columns, policies or data without explicit approval.
- Avoid ad hoc Dashboard schema edits once migration-based changes are adopted; reconcile any manual change into migration history.
- If schema was created manually in the Dashboard, inspect and reconcile remote schema/history before pushing an initial migration.
- Update `docs/database/schema.md` after approved schema changes.

The Supabase Dashboard remains useful for inspecting data, users, logs and project settings.

## UI/UX Standards

All user-facing interfaces MUST comply with
[UI_UX_STANDARDS.md](./UI_UX_STANDARDS.md).

Before implementing or modifying any page, component,
form, layout, or user interaction:

1. Read `UI_UX_STANDARDS.md`.
2. Reuse existing design tokens and shared UI components.
3. Follow the defined theme, responsive, accessibility,
   and interaction standards.
4. Implement appropriate loading, empty, error,
   success, and pending states.
5. Verify the implementation against the UI
   verification checklist.

### Restrictions

- MUST NOT introduce new UI libraries without approval.
- MUST NOT introduce new global styling conventions
  without approval.
- MUST NOT duplicate existing reusable components.
- MUST NOT modify unrelated UI implementations.
- MUST NOT override documented business logic to
  satisfy a UI requirement.
- MUST NOT claim verification checks have passed
  unless they have actually been performed.

If a requirement is ambiguous or conflicts with
existing standards, report the conflict and request
project-owner approval before proceeding.

## Commands
Use commands actually defined in `package.json`. Expected checks:
```bash
npm run dev
npm run lint
npx tsc --noEmit
npm test
npm run build
```
Never claim a command passed unless it was run successfully.

## Documentation Maintenance
- Domain behavior changes: `docs/domain/business_logic.md`.
- Schema changes: migration files and `docs/database/schema.md`.
- Engineering workflow or architecture changes: this file or `IMPLEMENTATION_GUIDELINES.md`.
- Major user-visible changes: `CHANGELOG.md`, if maintained.
- Setup/usage changes: `README.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
