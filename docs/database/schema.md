# Database Schema

## Status and Purpose
This is a proposed logical schema based on the current product requirements. It is not evidence that these tables already exist in Supabase and is not authorization to create or modify the hosted database.

The executable source of truth for schema changes actually applied is `supabase/migrations/`. Keep this document aligned with approved migrations.

## Conventions
- PostgreSQL via Supabase.
- Supabase Auth identities live in `auth.users`.
- User-owned records reference `auth.users(id)` through `user_id`.
- Prefer UUID primary keys.
- Use `timestamptz` for event and audit timestamps.
- Enable RLS on every user-owned table.
- Never expose the service-role key to browser code.

## Proposed Tables

### `profiles` (optional)
| Column | Proposed type | Notes |
|---|---|---|
| `id` | `uuid` | PK; FK to `auth.users(id)` |
| `full_name` | `text` | Optional display name |
| `avatar_url` | `text` | Optional avatar URL |
| `created_at` | `timestamptz` | Creation time |
| `updated_at` | `timestamptz` | Update time |

Profile necessity and whether it is created automatically at sign-up are not yet decided. Do not duplicate authentication credentials here.

### `applications`
| Column | Proposed type | Notes |
|---|---|---|
| `id` | `uuid` | PK |
| `user_id` | `uuid` | Required owner; FK to `auth.users(id)` |
| `company_name` | `text` | Required |
| `role_title` | `text` | Required |
| `status` | `text` or PostgreSQL enum | Required; approved domain status |
| `applied_at` | `timestamptz` | Nullable until submitted |
| `last_activity_at` | `timestamptz` | Used by stale indicator |
| `created_at` | `timestamptz` | Creation time; current duplicate rule uses this |
| `updated_at` | `timestamptz` | Update time |

Approved status values: `wishlist`, `applied`, `interview`, `offer`, `accepted`, `declined`, `rejected`, `ghosted`, `archived`.

Potential fields such as job URL, location, salary range, employment type, source, description and notes are not confirmed requirements. Add only after agreement.

A database enum or check constraint can restrict status values, but does not by itself enforce the allowed transition graph. Transition validation belongs in trusted domain operations as well.

### `application_activities`
| Column | Proposed type | Notes |
|---|---|---|
| `id` | `uuid` | PK |
| `application_id` | `uuid` | Required FK to `applications(id)` |
| `user_id` | `uuid` | Required owner; FK to `auth.users(id)` |
| `activity_type` | `text` | Controlled values need definition |
| `description` | `text` | Optional detail |
| `created_at` | `timestamptz` | Event timestamp |

Possible activity categories include application submitted, employer response, user follow-up, interview update, status update and note. This list is illustrative, not finalized. Define which activity types count as employer responses and which update `last_activity_at` before implementing those rules. Ensure the child record owner matches the parent application's owner.

### `interviews`
| Column | Proposed type | Notes |
|---|---|---|
| `id` | `uuid` | PK |
| `application_id` | `uuid` | Required FK to `applications(id)` |
| `user_id` | `uuid` | Required owner; FK to `auth.users(id)` |
| `interview_type` | `text` | Optional; allowed values TBD |
| `scheduled_at` | `timestamptz` | Optional scheduled time |
| `notes` | `text` | Optional |
| `created_at` | `timestamptz` | Creation time |

Interviewer, meeting URL/location, outcome, round number and rescheduling history are not confirmed.

### `offers`
| Column | Proposed type | Notes |
|---|---|---|
| `id` | `uuid` | PK |
| `application_id` | `uuid` | Required FK to `applications(id)` |
| `user_id` | `uuid` | Required owner; FK to `auth.users(id)` |
| `salary_amount` | `numeric` | Optional amount |
| `currency` | `text` | Optional currency code |
| `offered_at` | `timestamptz` | Optional offer date |
| `decision_at` | `timestamptz` | Optional decision time |
| `created_at` | `timestamptz` | Creation time |

Compensation period (monthly/annual), benefits, bonus, expiration and negotiation history are not confirmed. Do not assume a salary amount is monthly or annual without an explicit period field/rule.

## Proposed Relationships
```text
auth.users
  ├── profiles                 (one-to-zero-or-one)
  ├── applications             (one-to-many)
  ├── application_activities   (one-to-many, owner-scoped)
  ├── interviews               (one-to-many, owner-scoped)
  └── offers                   (one-to-many, owner-scoped)

applications
  ├── application_activities   (one-to-many)
  ├── interviews               (one-to-many)
  └── offers                   (one-to-many)
```

Choose foreign-key deletion behavior explicitly. Do not assume `CASCADE` without deciding how history retention and deletion policy should work.

## Constraints and Indexes to Consider
- Primary keys and required foreign keys.
- Required/non-empty company and role values.
- A constraint limiting status to the approved values.
- Indexes on `applications(user_id)`, `(user_id, status)`, and relevant date columns.
- Indexes on `application_activities(application_id, created_at)`, `interviews(application_id, scheduled_at)`, and `offers(application_id)`.
- Integrity checks ensuring child ownership matches parent ownership.
- Unique `profiles.id`, if profiles are adopted.

The duplicate guard is a rolling 30-day warning-and-confirm flow over active statuses. A simple unique constraint is not equivalent and must not remove the explicit override behavior.

## Row-Level Security
Enable RLS on every user-owned table. Policy intent:
- Users can select only their own rows.
- Users can insert only rows with their authenticated `user_id`.
- Users can update only their own rows and cannot transfer ownership.
- Users can delete only their own rows if deletion is approved by product policy.
- Child records must be scoped to the owner of the parent application.

Test with at least two authenticated users. UI filtering is not authorization.

## Re-application and Historical Attempts
The domain allows re-application from `rejected`, `ghosted`, and `archived`, but persistence is undecided. Before implementation, choose between:
1. A single application row with a separate attempt/history entity; or
2. A new application record per attempt, related to a shared opportunity/company-role concept.

Do not overwrite previous dates, activities, interviews or offers in a way that destroys prior-attempt history.

## Migration Workflow
- Store SQL migrations in `supabase/migrations/`.
- Create migrations with the Supabase CLI.
- Review SQL and preview hosted changes using `npx supabase db push --dry-run --remote`.
- Apply to the linked hosted project only after explicit approval using `npx supabase db push --remote`.
- If the Dashboard was used to create tables before migration adoption, inspect and reconcile remote schema and migration history before pushing an initial migration.
- Update this document after each approved schema change.

## Decisions Required Before Finalizing
1. Is `profiles` needed, and how is it created?
2. What are the final application fields?
3. How are re-application attempts represented?
4. What are the activity types and their effects?
5. What interview fields and lifecycle are required?
6. What offer fields are required, including compensation period?
7. What is the deletion/retention policy and FK delete behavior?
8. Use enum or text plus check constraint for status/activity types?
9. What timezone/date semantics are authoritative?
10. Are export, retention or audit-history features required?
