# Job Application Tracker

A personal workspace for tracking job applications from the first saved opportunity through interviews and offers. Built with Next.js App Router, React, TypeScript, Tailwind CSS and Supabase Auth and PostgreSQL.

## Using the tracker

1. Register or sign in, then open **Profile** from the sidebar to set your name, time zone and profile photo (PNG, JPEG or WebP, up to 2 MB).
2. Open **Applications** to save a role, record an application or search previous attempts. Each application can record its source, job posting link, priority, notes and the resume you sent. If you apply again, use **Re-apply** to keep the attempts linked.
3. Open an application to update its status, log responses and notes, schedule interviews or record an offer.
4. Open **Resumes** to upload the resumes you send (PDF or Word .docx, up to 5 MB each). Choose one on each application. Select **Preview** on the Resumes page or in application details to read a PDF in place. Word files are download-only.
5. Open **Companies** to see every company you've applied to. Companies are added automatically from your applications; you can add details, a logo (PNG, JPEG or WebP, up to 1 MB) and background notes.
6. Check **Dashboard** for upcoming interviews and pending offers. **Follow-ups** highlights applications due for a response check and those with no recent activity.

## Organizing applications with tags

Open **Settings** using the gear beside your profile. Search the built-in tags or create a private tag with a name and color. Editing a tag updates it across your applications. Deleting it removes its assignments and keeps the applications.

Expand **Tags** when adding or editing an application. On **Applications**, combine tags with company or role search and status filters, then select **Apply filters**. For example, selecting Interview with Remote and Hybrid finds interview attempts with either tag. **Clear tags** keeps the other search criteria.

Re-applying copies the current tags once. You can change each attempt's selection independently.

## Installing the app

The tracker is a Progressive Web App. On a phone or desktop browser, open it over HTTPS and install it:

- **Chrome or Edge (Android, Windows, macOS, Linux):** use the install icon in the address bar, or **Install app** in the browser menu.
- **Safari on iPhone or iPad:** tap **Share**, then **Add to Home Screen**.

The installed app opens in its own window with shortcuts to **Add application** and **Follow-ups**. It still needs a connection: without one it shows an offline page, and your data stays safely online. For privacy, pages and account data are never stored on the device; only the app's static scripts and styles are cached.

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

The migrations also create three private Storage buckets, `resumes` (PDF and DOCX, 5 MB), `company-logos` (PNG, JPEG and WebP, 1 MB) and `avatars` (PNG, JPEG and WebP, 2 MB), with policies that limit each user to their own folder. Do not create them by hand in the Dashboard. Uploads go through Server Actions, whose body limit is raised to 6 MB in [next.config.ts](next.config.ts).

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

### Testing the installable app locally

The service worker registers only in production builds. Run `npm run build` and then `npm start`, and open the app on `http://127.0.0.1:3000`, which browsers treat as secure. In Chrome DevTools, **Application → Manifest** and **Service workers** show the install status, and **Network → Offline** shows the offline page. Deployed, the app must be served over HTTPS to be installable.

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
