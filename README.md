# Job Application Tracker

A personal workspace for tracking job applications from the first saved opportunity through interviews and offers. Built with Next.js App Router, React, TypeScript, Tailwind CSS and Supabase Auth and PostgreSQL.

## Using the tracker

1. Register or sign in, then open **Profile** from the sidebar to set your name and time zone.
2. Open **Applications** to save a role, record an application or search previous attempts. If you apply again, use **Re-apply** to keep the attempts linked.
3. Open an application to update its status, log responses and notes, schedule interviews or record an offer.
4. Check **Dashboard** for upcoming interviews and pending offers. **Follow-ups** highlights applications due for a response check and those with no recent activity.

## Local setup

Use Node.js 24 with npm and a Supabase project. To run Supabase locally, start Docker Desktop first. The repository includes the Supabase CLI as a development dependency.

From the repository root, install dependencies and create a local environment file. Skip the copy command if you already have `.env.local`.

```powershell
npm ci
Copy-Item .env.example .env.local
```

### Configure Supabase

For a fresh local database, run `npx supabase start`. The CLI starts the local services and applies the [migrations](supabase/migrations/) on initial setup. Use `npx supabase status` to find the project URL, publishable key and local email inbox.

For an existing hosted project, use its project URL and publishable key. Check that its migration history matches the repository before using it. Follow the [migration workflow](IMPLEMENTATION_GUIDELINES.md#8-migration-safety) for any missing changes.

Set these values in `.env.local`.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key for that project |
| `NEXT_PUBLIC_SITE_URL` | `http://127.0.0.1:3000` for local development |

The browser can read all three values. Never put a service role key or database password in a `NEXT_PUBLIC_` variable.

Enable email/password authentication in Supabase Auth. Set the Site URL to the app origin and allow these redirects for confirmation and password recovery.

- `http://127.0.0.1:3000/auth/callback`
- `http://127.0.0.1:3000/auth/callback?next=/reset-password`

### Start the app

Run `npm run dev` and open [the tracker](http://127.0.0.1:3000). Use the same hostname throughout sign-in and email confirmation so the browser can access the original session cookies. Restart the development server after editing environment variables.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Check TypeScript types |
| `npm test` | Run the Vitest suite |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npx supabase stop` | Stop local Supabase services |

## Project documentation

- [Business rules](docs/domain/business_logic.md) cover status transitions, follow-ups, duplicate detection and archiving.
- [Database schema](docs/database/schema.md) describes ownership, relationships and row-level security.
- [Implementation guidelines](IMPLEMENTATION_GUIDELINES.md) and [UI standards](UI_UX_STANDARDS.md) cover development and verification.
- [Changelog](CHANGELOG.md) records user-visible changes.
