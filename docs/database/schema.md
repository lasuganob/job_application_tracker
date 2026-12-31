# Database Schema

## 1. Purpose and Authority

This document defines the initial database schema for the Job Application Tracker. It is the required schema contract for the initial database migration and application implementation.

- Supabase Auth owns authentication identities in `auth.users`.
- Application-owned user profile data is stored in `public.profiles`.
- All application tables are in the `public` schema.
- SQL migrations in `supabase/migrations/` are the executable source of truth for database changes that have actually been applied.
- This document describes the intended initial schema. It does not claim that the migration has been created or applied.

## 2. Database Conventions

- PostgreSQL is provided by Supabase.
- Primary keys use `uuid` and default to `gen_random_uuid()`, except `profiles.id`, which uses the corresponding `auth.users.id`.
- All timestamps use `timestamptz` and are stored as absolute instants.
- The application timezone is stored per user in `profiles.timezone`; the default is `Asia/Manila`.
- Every user-owned table has a `user_id` ownership reference to `auth.users(id)`, except `profiles`, whose primary key is also its user reference.
- Row Level Security (RLS) is enabled on every table in `public`.
- The browser may use only the Supabase publishable key. The service-role key is server-only and is never exposed to the browser.

## 3. Supabase Authentication and Profiles

### 3.1 `auth.users` — Supabase-managed

`auth.users` is created and managed by Supabase Auth. It is not created, altered, or seeded by this application's migrations. Supabase Auth is responsible for registration, login, credentials, email confirmation, and authentication-provider data.

The application references `auth.users.id` as the canonical identity. It does not create a second authentication `users` table and does not copy passwords, credential hashes, provider tokens, or authentication metadata into `public` tables.

### 3.2 `public.profiles` — application-managed

One profile row is created automatically for each new Auth user by a database trigger on `auth.users` insertion.

| Column | Type | Null | Default / constraint | Description |
|---|---|---:|---|---|
| `id` | `uuid` | No | PK; FK to `auth.users(id)` with `ON DELETE CASCADE` | Same UUID as the Auth user |
| `full_name` | `text` | Yes | — | User's display name |
| `avatar_path` | `text` | Yes | Unique; must start with `<id>/` | Object path of the profile photo in the `avatars` bucket (`20261222162742_add_profile_photos.sql`) |
| `avatar_url` | `text` | Yes | — | Legacy. Filled from signup metadata by the signup trigger; not read or shown by the app (`PROFILE_PHOTO_PLAN.md`, P1). Not dropped. |
| `timezone` | `text` | No | `Asia/Manila` | IANA timezone used for calendar-based application rules and date display |
| `created_at` | `timestamptz` | No | `now()` | Profile creation time |
| `updated_at` | `timestamptz` | No | `now()` | Last profile update time |

`profiles.id` is both the primary key and the foreign key to `auth.users.id`, enforcing a one-to-one relationship. Profile rows contain application profile/preferences only; authentication credentials remain in `auth.users`.

RLS permits an authenticated user to select and update only the profile whose `id = auth.uid()`. Profile creation is performed by the signup trigger, not by a client-side insert. The trigger function is owned by the database and uses a fixed, safe `search_path`.

## 4. Application Tables

### 4.1 `public.applications`

One row represents one application attempt for a particular company and role. Re-applying creates a new row; previous attempts are retained and linked through `previous_application_id`.

| Column | Type | Null | Default / constraint | Description |
|---|---|---:|---|---|
| `id` | `uuid` | No | PK; `gen_random_uuid()` | Application attempt ID |
| `user_id` | `uuid` | No | FK to `auth.users(id)` with `ON DELETE CASCADE` | Owner |
| `previous_application_id` | `uuid` | Yes | FK to `applications(id)` with `ON DELETE SET NULL` | Immediately preceding attempt, when this is a re-application |
| `company_id` | `uuid` | No | FK `(company_id, user_id)` to `companies(id, user_id)`, `ON DELETE NO ACTION`; set by trigger | Linked company (Section 4.6) |
| `company_name` | `text` | No | Must not be blank after trimming | Company name as entered; kept equal to the linked company's name on rename |
| `role_title` | `text` | No | Must not be blank after trimming | Job title as entered |
| `status` | `text` | No | Default `wishlist`; CHECK constraint | Current application status |
| `applied_at` | `timestamptz` | Yes | — | Submission time; null until submitted |
| `last_activity_at` | `timestamptz` | No | `now()` | Most recent recorded activity time |
| `source` | `text` | Yes | CHECK constraint when present | Where the job was found |
| `job_url` | `text` | Yes | At most 2048 characters; must start with `http://` or `https://` | Job posting link |
| `priority` | `text` | Yes | CHECK constraint when present | `high`, `medium`, or `low` |
| `notes` | `text` | Yes | At most 5000 characters | Free-form notes about this attempt |
| `resume_id` | `uuid` | Yes | FK `(resume_id, user_id)` to `resumes(id, user_id)` with `ON DELETE SET NULL (resume_id)` | Resume sent with this attempt (Section 4.5) |
| `created_at` | `timestamptz` | No | `now()` | Attempt creation time |
| `updated_at` | `timestamptz` | No | `now()` | Last row update time |

Allowed `status` values are exactly:

- `wishlist`
- `applied`
- `interview`
- `offer`
- `accepted`
- `declined`
- `rejected`
- `ghosted`
- `archived`

The database CHECK constraint enforces the allowed values. The application's trusted server-side domain layer enforces the permitted transition graph. A direct status update that bypasses domain validation is not an approved application operation.

`previous_application_id` must refer to an application owned by the same user. An application cannot refer to itself. The relationship is optional and links each re-application attempt to the immediately previous attempt.

Allowed `source` values are exactly `linkedin`, `indeed`, `mynimo`, `glassdoor`, `jobstreet`, `company_website`, `referral`, and `other`. `source`, `job_url`, `priority`, and `notes` are optional with no default (added by `20261222093140_add_application_details.sql`; all three applied to the hosted project on 2026-12-22 with owner approval). `resume_id` was added by `20261222093147_add_resumes.sql` and `company_id` by `20261222093153_add_companies.sql`, which backfilled it for existing rows.

### 4.2 `public.application_activities`

Each row is a chronological event or note associated with one application attempt.

| Column | Type | Null | Default / constraint | Description |
|---|---|---:|---|---|
| `id` | `uuid` | No | PK; `gen_random_uuid()` | Activity ID |
| `application_id` | `uuid` | No | FK to `applications(id)` with `ON DELETE CASCADE` | Related application attempt |
| `user_id` | `uuid` | No | FK to `auth.users(id)` with `ON DELETE CASCADE` | Owner; must match parent application owner |
| `activity_type` | `text` | No | CHECK constraint | Activity category |
| `description` | `text` | Yes | — | Optional explanatory detail |
| `occurred_at` | `timestamptz` | No | `now()` | Time the activity occurred |
| `created_at` | `timestamptz` | No | `now()` | Time the activity row was recorded |

Allowed `activity_type` values are exactly `application_submitted`, `employer_response`, `follow_up_sent`, `interview_scheduled`, `interview_completed`, `status_changed`, and `note`.

An `employer_response` activity is the authoritative record that the employer has responded for follow-up calculations. Any newly recorded activity updates the parent application's `last_activity_at` to the greatest of its current value and the activity's `occurred_at`. Recording `application_submitted` also sets `applied_at` when the application is first submitted. Activity creation and corresponding parent timestamp updates occur in the same database transaction.

### 4.3 `public.interviews`

Each row represents one interview event or scheduled interview round for an application attempt. An application may have multiple interview rows.

| Column | Type | Null | Default / constraint | Description |
|---|---|---:|---|---|
| `id` | `uuid` | No | PK; `gen_random_uuid()` | Interview ID |
| `application_id` | `uuid` | No | FK to `applications(id)` with `ON DELETE CASCADE` | Related application attempt |
| `user_id` | `uuid` | No | FK to `auth.users(id)` with `ON DELETE CASCADE` | Owner; must match parent application owner |
| `interview_type` | `text` | Yes | — | Interview format or round type |
| `scheduled_at` | `timestamptz` | Yes | — | Scheduled interview time |
| `interviewer_name` | `text` | Yes | — | Interviewer's name |
| `meeting_url` | `text` | Yes | — | Online meeting URL |
| `location` | `text` | Yes | — | Physical interview location or additional location detail |
| `outcome` | `text` | No | Default `scheduled`; CHECK constraint | Interview state |
| `notes` | `text` | Yes | — | Interview notes |
| `created_at` | `timestamptz` | No | `now()` | Row creation time |
| `updated_at` | `timestamptz` | No | `now()` | Last row update time |

Allowed `outcome` values are exactly `scheduled`, `completed`, `cancelled`, and `no_show`.

### 4.4 `public.offers`

Each row represents an offer received for an application attempt. An application may have multiple offer rows to preserve revised or competing offers.

| Column | Type | Null | Default / constraint | Description |
|---|---|---:|---|---|
| `id` | `uuid` | No | PK; `gen_random_uuid()` | Offer ID |
| `application_id` | `uuid` | No | FK to `applications(id)` with `ON DELETE CASCADE` | Related application attempt |
| `user_id` | `uuid` | No | FK to `auth.users(id)` with `ON DELETE CASCADE` | Owner; must match parent application owner |
| `salary_amount` | `numeric(12,2)` | Yes | Must be non-negative when present | Offered compensation amount |
| `currency` | `char(3)` | Yes | — | ISO 4217 currency code |
| `compensation_period` | `text` | Yes | CHECK constraint when present | `hourly`, `daily`, `weekly`, `monthly`, or `annually` |
| `bonus_amount` | `numeric(12,2)` | Yes | Must be non-negative when present | Stated bonus amount |
| `benefits` | `text` | Yes | — | Benefits description |
| `offered_at` | `timestamptz` | Yes | — | Date offer was received |
| `expires_at` | `timestamptz` | Yes | — | Offer expiration time |
| `decision_at` | `timestamptz` | Yes | — | Date the user made a decision |
| `notes` | `text` | Yes | — | Offer and negotiation notes |
| `created_at` | `timestamptz` | No | `now()` | Row creation time |
| `updated_at` | `timestamptz` | No | `now()` | Last row update time |

The application status (`offer`, `accepted`, or `declined`) remains on `applications.status`. The offer row stores the details of the offer itself.

### 4.5 `public.resumes`

Added by `20261222093147_add_resumes.sql` (applied to the hosted project on 2026-12-22 with owner approval). Each row is one uploaded resume file. Resumes can be added and deleted only; deleting is a soft delete so applications that used the resume keep its file name.

| Column | Type | Null | Default / constraint | Description |
|---|---|---:|---|---|
| `id` | `uuid` | No | PK; `gen_random_uuid()` | Resume ID (the application supplies it so the Storage path can use it) |
| `user_id` | `uuid` | No | FK to `auth.users(id)` with `ON DELETE CASCADE` | Owner |
| `file_name` | `text` | No | 1–255 characters after trimming | Sanitized original file name, shown to the user |
| `storage_path` | `text` | No | Unique; must start with `<user_id>/` | Object path in the `resumes` bucket |
| `content_type` | `text` | No | `application/pdf` or `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | Type detected from the file content |
| `size_bytes` | `integer` | No | 1 to 5242880 | File size |
| `deleted_at` | `timestamptz` | Yes | — | Set when the user deletes the resume; the file is removed from Storage |
| `created_at` | `timestamptz` | No | `now()` | Upload time |

`(id, user_id)` is unique to support the owner-matched foreign key from `applications`. The `resumes_enforce_immutability` trigger permits exactly one kind of update: setting `deleted_at` from null to a value. Renaming, replacing, and undeleting are rejected (`23514`).

### 4.6 `public.companies`

Added by `20261222093153_add_companies.sql` (applied to the hosted project on 2026-12-22 with owner approval). Each row is a company the user applies to or is considering. Every application is linked to one company.

| Column | Type | Null | Default / constraint | Description |
|---|---|---:|---|---|
| `id` | `uuid` | No | PK; `gen_random_uuid()` | Company ID |
| `user_id` | `uuid` | No | FK to `auth.users(id)` with `ON DELETE CASCADE` | Owner |
| `name` | `text` | No | 1–200 characters after trimming; unique per user after trimming and lowercasing | Company name |
| `website_url` | `text` | Yes | At most 2048 characters; `http(s)://` | Company website |
| `linkedin_url` | `text` | Yes | At most 2048 characters; `http(s)://` | LinkedIn page |
| `industry` | `text` | Yes | At most 100 characters | Industry |
| `location` | `text` | Yes | At most 200 characters | Location |
| `summary` | `text` | Yes | At most 5000 characters | Background summary |
| `logo_path` | `text` | Yes | Unique; must start with `<user_id>/` | Object path in the `company-logos` bucket |
| `created_at` | `timestamptz` | No | `now()` | Row creation time |
| `updated_at` | `timestamptz` | No | `now()` | Last row update time |

Company triggers:

| Trigger | Table | Behavior |
|---|---|---|
| `applications_link_company` | `applications` (before insert, or update of `company_name` or `company_id`) | Creates the user's company named `btrim(company_name)` if none matches after trimming and lowercasing, then sets `company_id` to the matching company. The link is always derived from the name, so a direct write cannot leave an application unlinked or point it at a differently named company. Security invoker. |
| `companies_propagate_name` | `companies` (after update of `name`, when it changed) | Sets `company_name` on every linked application in the same transaction; the linking trigger resolves each back to the same company. |
| `companies_set_updated_at` | `companies` (before update) | Maintains `updated_at`. |

Renaming a company to a name that normalizes to another of the user's companies fails on `companies_user_normalized_name_key` (`23505`). Changing an application's company name to a different company relinks it; the previous company is kept even if it has no applications left.

Backfill: the migration created one company per user and normalized `company_name`, spelled as in that group's most recently created application, linked every existing application, and then made `company_id` NOT NULL. The backfill changed existing applications' `updated_at` but not their status, dates, or activities.

## 5. Relationships and Ownership

```text
auth.users (Supabase-managed)
  ├── public.profiles                 one-to-one
  ├── public.applications             one-to-many
  ├── public.application_activities   one-to-many
  ├── public.interviews                one-to-many
  ├── public.offers                    one-to-many
  ├── public.resumes                   one-to-many
  └── public.companies                 one-to-many

public.companies
  └── public.applications              one-to-many (every application has exactly one company)

public.resumes
  └── public.applications              one-to-many (optional resume_id)

public.applications
  ├── public.applications              self-reference for re-application history
  ├── public.application_activities   one-to-many
  ├── public.interviews                one-to-many
  └── public.offers                    one-to-many
```

Every child row's `user_id` must equal the `user_id` of its parent application. This is enforced with a composite foreign key from `(application_id, user_id)` to a unique `(id, user_id)` key on `applications`. The same ownership rule applies to `previous_application_id`, `resume_id` (to `resumes(id, user_id)`), and `company_id` (to `companies(id, user_id)`), so an application can never use another user's resume or company.

Foreign-key deletion behavior is fixed as follows:

- Deleting an Auth user cascades to that user's profile and owned application data.
- Deleting an application attempt cascades to its activities, interviews, and offers.
- Deleting an application attempt sets `previous_application_id` to null on any later attempt that referenced it.
- The application UI does not expose hard deletion of individual application attempts. Users use `archived` to remove an item from active workflows.
- Deleting a company that still has applications fails (`applications_company_same_user_fkey` is `ON DELETE NO ACTION`, SQLSTATE `23503`). `NO ACTION` rather than `RESTRICT` is deliberate: the check runs at the end of the statement, so deleting an Auth user, which cascades to both companies and applications, cannot fail on the order of the cascades.
- Resumes are never hard-deleted by users. If a resume row is removed (only when its Auth user is deleted), `resume_id` is set to null on applications that used it.

## 6. Indexes and Integrity Constraints

Create the following indexes and constraints:

- Primary-key indexes on every table.
- `applications(user_id)`.
- `applications(user_id, status)`.
- `applications(user_id, created_at)` for the duplicate lookback.
- `applications(user_id, last_activity_at)` for stale-application queries.
- `applications(user_id, id)` as a unique key supporting owner-matched composite foreign keys.
- `application_activities(application_id, occurred_at DESC)`.
- `application_activities(user_id, application_id)`.
- `interviews(application_id, scheduled_at)`.
- `interviews(user_id, application_id)`.
- `offers(application_id)`.
- `offers(user_id, application_id)`.
- `applications(user_id, resume_id)` where `resume_id` is not null.
- `applications(user_id, company_id)`.
- `resumes(user_id, created_at DESC)` where `deleted_at` is null; `resumes(storage_path)` unique; `resumes(id, user_id)` unique.
- `companies(user_id, lower(btrim(name)))` unique (one company per normalized name); `companies(logo_path)` unique; `companies(id, user_id)` unique.
- Non-empty trimmed values for `applications.company_name` and `applications.role_title`.
- Valid status, activity type, interview outcome, compensation period, application source, and priority values as defined above.
- Length and `http(s)://` checks on `applications.job_url`, `applications.notes`, and the optional `companies` columns; resume content type and size checks.
- Non-negative offer compensation amounts when present.
- Same-user ownership checks for all parent-child and previous-attempt relationships.

The duplicate guard is application logic, not a unique database constraint: before creating an application attempt, compare the same user's active applications created within the previous 30 days. Active statuses for this check are `wishlist`, `applied`, `interview`, and `offer`. Company names are compared after trimming and lowercasing; role titles are compared after trimming. A match produces a warning and requires explicit user confirmation to proceed. The user may proceed after confirmation, so the database must not reject the duplicate with a unique constraint.

## 7. Row-Level Security

Enable RLS on `public.profiles`, `public.applications`, `public.application_activities`, `public.interviews`, `public.offers`, `public.resumes`, and `public.companies`.

Policies enforce the following rules:

- `profiles`: authenticated users may select and update only the row where `id = auth.uid()`. Inserts are performed by the signup trigger. No client delete policy is provided.
- `applications`: authenticated users may select, insert, and update only rows where `user_id = auth.uid()`. Updates cannot change `user_id`. No client delete policy is provided.
- `application_activities`, `interviews`, and `offers`: authenticated users may select, insert, and update only rows where `user_id = auth.uid()` and the referenced application belongs to the same user. Updates cannot change `user_id` or `application_id` (enforced by triggers; see Section 10). Activities cannot be updated at all. No client delete policy is provided.
- `resumes`: authenticated users may select, insert, and update only rows where `user_id = auth.uid()`. The only permitted update is the soft delete (Section 4.5). No client delete policy is provided.
- `companies`: authenticated users may select, insert, update, and delete only rows where `user_id = auth.uid()`. A delete still fails while applications are linked (Section 5).
- Unauthenticated access is denied.

Table privileges: the project does not auto-expose new `public` tables to the Data API roles, so privileges are granted explicitly (`20261221162430_grant_authenticated_table_access.sql`). `authenticated` has `SELECT, UPDATE` on `profiles` and `SELECT, INSERT, UPDATE` on `applications`, `application_activities`, `interviews`, and `offers`. `resumes` has `SELECT, INSERT, UPDATE` (no `DELETE`; deleting a resume is a soft delete). `companies` has `SELECT, INSERT, UPDATE, DELETE`: it is the **only table with a client `DELETE` grant**. No other table grants `DELETE`, and `anon` has no table privileges. Any new table needs its own explicit grants in its migration.

The database constraints and RLS policies are mandatory security boundaries. Filtering records in the UI is not authorization. Test policies using at least two distinct authenticated users, including cross-user parent/child access attempts.

## 8. Domain Rules Implemented Against This Schema

The domain behavior is defined in `docs/domain/business_logic.md`. The schema supports these rules as follows:

- Status values are constrained by the `applications.status` CHECK constraint. Transitions are validated by the server-side domain layer and again by the database (Section 10).
- `applied_at` records the first submission time for the current attempt.
- A follow-up becomes due seven calendar days after `applied_at` while status is `applied`, if no `employer_response` activity has been recorded for that attempt.
- An application is stale after 21 calendar days without a recorded activity while status is `applied` or `interview`; `last_activity_at` is the reference timestamp.
- Re-application creates a new `applications` row linked to the immediately preceding attempt. Previous attempts and their child history remain intact.
- Duplicate detection uses the rolling 30-day warning-and-confirm rule defined in Section 6.
- Calendar-day calculations use the timezone stored in `profiles.timezone`; timestamps remain stored as `timestamptz`.

## 9. Migration Requirements

The initial migration must:

1. Create the `public.profiles`, `public.applications`, `public.application_activities`, `public.interviews`, and `public.offers` tables with the columns, types, defaults, constraints, foreign keys, and indexes specified in this document.
2. Reference the existing `auth.users(id)` table; it must not attempt to create an Auth users table.
3. Create the profile-on-signup trigger and its trigger function.
4. Create the timestamp-maintenance and activity-to-application timestamp behavior specified above.
5. Enable RLS and create the policies specified in Section 7.
6. Be tested locally before it is applied to the hosted Supabase project.

Create migration files with the Supabase CLI and review the generated SQL. Preview remote changes with `npx supabase db push --dry-run --remote`. Apply to the hosted project only after explicit user approval with `npx supabase db push --remote`. Do not make manual Dashboard schema changes after migration management begins; represent subsequent schema changes as new migrations and update this document in the same change.

## 10. Lifecycle Enforcement and Domain Operations

Added by `20261221154241_protect_child_rows.sql` and `20261221154249_application_lifecycle_operations.sql`. Status: applied to the hosted project on 2026-12-22 with owner approval. Not yet exercised by automated database tests (no local Supabase stack).

### Triggers

| Trigger | Table | Behavior |
|---|---|---|
| `applications_enforce_lifecycle` | `applications` (before insert/update) | New rows must start as `wishlist` or `applied`. A status change must follow the transition graph in `business_logic.md` section 1 (re-application is not an in-place transition). Leaving `applied` for any status except `archived` requires `applied_at`. |
| `application_activities_prevent_update` | `application_activities` (before update) | Rejects every update; activity history is append-only. |
| `interviews_prevent_reparenting`, `offers_prevent_reparenting` | `interviews`, `offers` (before update) | Rejects changes to `user_id` or `application_id`. |
| `resumes_enforce_immutability` | `resumes` (before update) | Only `deleted_at` may change, and only from null to a value. |
| `applications_check_resume` | `applications` (before insert, or update of `resume_id`) | Rejects newly selecting a deleted resume (`23514`). An unchanged reference to an already-deleted resume stays valid, so older applications can still be edited. |
| `applications_link_company`, `companies_propagate_name` | see Section 4.6 | Company linking and rename propagation. |

Trigger functions raise SQLSTATE `23514` for rule violations and `42501` for forbidden changes.

### Functions

All are `security invoker` (RLS applies), use an empty `search_path`, and are executable by `authenticated` only. Each runs as one transaction.

| Function | Purpose |
|---|---|
| `is_allowed_status_transition(from, to)` | The transition graph, used by the trigger and functions below. |
| `create_application(company, role, status, source, job_url, priority, notes, resume_id)` | Inserts an application; the last five parameters are optional and default to null. When `status = 'applied'`, also inserts `application_submitted` (which sets `applied_at`). The company link is set by `applications_link_company`. Signature replaced twice: the three-argument version was dropped by `20261222093140_add_application_details.sql` and the seven-argument version by `20261222093147_add_resumes.sql`. |
| `change_application_status(id, to_status)` | Locks the row, validates the transition, updates status, inserts `status_changed`; inserts `application_submitted` when moving to `applied`; on `accepted`/`declined` sets `decision_at` on the most recent offer if empty. |
| `reapply_application(previous_id)` | From `rejected`/`ghosted`/`archived` only, and only when no later attempt exists: inserts a new `applied` attempt linked by `previous_application_id` and its `application_submitted` activity. Copies `company_name`, `role_title`, `source`, `job_url`, and `priority`; `notes` and `resume_id` start empty. The previous attempt is not modified. |
| `schedule_interview(application_id, ...)` | Inserts an interview and an `interview_scheduled` activity. Does not change status. |
| `update_interview(interview_id, ..., outcome)` | Updates an interview; the first change to `completed` inserts `interview_completed`. |

Functions raise `P0002` when the application or interview does not exist for the current user, and `23514` for rule violations.

Editing an application's details (`company_name`, `role_title`, `source`, `job_url`, `priority`, `notes`, `resume_id`) is a plain user-scoped update. It inserts no activity, and `last_activity_at` is changed only by `sync_application_activity`, so it does not change.

## 11. Storage

Added by `20261222093147_add_resumes.sql` and `20261222093153_add_companies.sql` (applied to the hosted project on 2026-12-22 with owner approval), and `20261222162742_add_profile_photos.sql` (applied to the hosted project on 2026-12-23 with owner approval). Not yet exercised by automated database tests (no local Supabase stack).

| Bucket | Public | Size limit | Allowed types | Object path |
|---|---|---|---|---|
| `resumes` | No | 5 MB | `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | `<user_id>/<resume_id>.pdf` or `.docx` |
| `company-logos` | No | 1 MB | `image/png`, `image/jpeg`, `image/webp` | `<user_id>/<company_id>/<uuid>.png` (or `.jpg`, `.webp`) |
| `avatars` | No | 2 MB | `image/png`, `image/jpeg`, `image/webp` | `<user_id>/<uuid>.png` (or `.jpg`, `.webp`) |

Policies on `storage.objects` for `authenticated`, per bucket: `SELECT` (needed for signed URLs), `INSERT`, and `DELETE`, each requiring `bucket_id` to match and the first folder of the object name to equal `auth.uid()`. There is no `UPDATE` policy: files are never overwritten; a new logo or photo gets a new path. All buckets are private: files are served only through short-lived signed URLs (60 seconds for resume downloads, 1 hour for logos and profile photos) created with the user's own session, never the service-role key.

The application, not the database, removes Storage objects: when a resume is deleted, a logo or profile photo is replaced or removed, and a company is deleted. A failed removal is logged and leaves an orphaned object; there is no cleanup job yet.

## 12. Application tags

Migration `20261231071121_add_application_tags.sql` adds the following schema. Verify each environment's migration history before deployment.

- `public.tags` holds a UUID, name, color key, category, timestamps and owner. Built-ins have a category and null owner. Custom rows default to `auth.uid()` with no category. RLS permits authenticated reads of built-ins and own rows, and writes to own rows only. Column grants limit inserts and edits to name and color.
- Partial unique indexes enforce lowercase names globally for built-ins and per owner for custom tags. The name trigger rejects built-in collisions. Check all custom names for conflicts before seeding new built-ins.
- `public.application_tags` has a primary key on (application_id, tag_id), an owner and a creation timestamp. Its composite application foreign key enforces matching ownership. The tag foreign key and insert policy require an existing built-in or own tag. RLS limits reads and removals to the owner. Deletes cascade from either parent to assignments. An index on (user_id, tag_id, application_id) supports filtering and usage counts.
- `save_tagged_application` creates through the existing creation function or updates details, then reconciles assignments in the same transaction. Omitted tags preserve assignments, an empty array clears them and invalid selections roll back the save. `reapply_application` copies assignments in the re-application transaction. Both functions use invoker privileges.
