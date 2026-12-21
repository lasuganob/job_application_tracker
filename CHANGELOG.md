# Changelog

All notable changes to this project are documented in this file.

This project follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versioning follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Email/password registration and sign-in with Supabase Auth, confirmation callback handling, and sign-out.
- Protected server-rendered dashboard with per-status counts, a recent applications list, and loading, empty, and error states.
- Persisted System/Light/Dark theme preference and accessible responsive authentication/dashboard layouts.
- `.env.example` documenting the public Supabase settings and app origin needed for auth confirmation links.
- ESLint 9 flat configuration for the installed Next.js and TypeScript rulesets.
- Applications: searchable, filterable, sortable, paginated list (table on wide screens, cards on narrow); create with a 30-day duplicate warning and explicit confirmation; detail page; edit company and role; confirmed status changes limited to allowed transitions; archive; re-apply as a new linked attempt with attempt history.
- Activity timeline on each application, with logging of employer responses, follow-ups, and notes in the profile timezone.
- Interviews: add, edit, and set outcomes; scheduling and completion are recorded in the activity history.
- Offers: record and edit compensation, currency, pay period, dates, benefits, and notes; future expiry is highlighted.
- Follow-ups page listing follow-ups due (7+ days after applying, no employer response) and applications with no activity for 21+ days, with quick actions.
- Dashboard sections for status counts, follow-ups due, stale applications, upcoming interviews, offers awaiting a decision, and recent applications, each loading independently.
- Profile page for name and timezone, change password, and a forgot-password/reset flow that never reveals whether an email is registered.
- Shared UI primitives (buttons, form fields, dialogs, empty/error states, skeletons, pagination) and route-level error and not-found pages.
- Vitest test suite (`npm test`) for transitions, duplicate matching, reminder boundaries, date handling, and input validation.

### Changed
- Added collapsible navigation and blank workspaces for Dashboard, Applications, Follow-ups, Companies, and Reports.
- The sidebar shows the account name (or email) and initials from the profile.
- Light and dark palettes with distinct, AA-contrast status badge colors.
- Supabase clients are typed with generated database types.
- Moved branding and theme controls to the sidebar and added an account menu with Profile and Sign out. The collapsed sidebar keeps navigation icons and the avatar accessible.

### Fixed
- Moved the sidebar toggle inside the header and kept profile and theme controls visible while scrolling on desktop, including when collapsed.
- Signed-in users could not read or save any data because the tables had no Data API grants; added explicit select/insert/update grants for `authenticated` (no delete, nothing for `anon`).
- Local development registration now defaults to the configured local callback origin when `NEXT_PUBLIC_SITE_URL` is omitted.

### Removed
- `.env.local` is no longer tracked by git; `.env*.local` files are ignored.

### Security
- Dashboard access and reads use the verified server-side Supabase user session and database RLS.
- Authentication uses only the Supabase publishable key in browser/server clients; no service-role key is exposed.
- New migrations enforce status transitions in the database, make status changes and other multi-step operations atomic, make activity history append-only, and prevent interviews and offers from being moved to another application.

---

## [0.1.0] - YYYY-MM-DD

### Added
- Initial project setup using Next.js, TypeScript, and Tailwind CSS.
- Supabase integration for authentication and database access.
- Initial database schema and migration structure.

### Changed

### Fixed

### Removed

### Security
