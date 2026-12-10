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

### Changed
- Added collapsible navigation and blank workspaces for Dashboard, Applications, Follow-ups, Companies, and Reports. The sidebar uses a placeholder name and avatar.
- Moved branding and theme controls to the sidebar and added an account menu with Profile and Sign out. The collapsed sidebar keeps navigation icons and the avatar accessible.

### Fixed
- Local development registration now defaults to the configured local callback origin when `NEXT_PUBLIC_SITE_URL` is omitted.

### Removed
- 

### Security
- Dashboard access and reads use the verified server-side Supabase user session and database RLS.
- Authentication uses only the Supabase publishable key in browser/server clients; no service-role key is exposed.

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
