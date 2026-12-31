# Business Logic

## Purpose
This document defines what the tracker does, independently of its framework, UI, and database implementation. Implementation guidance belongs in `AGENTS.md` and `IMPLEMENTATION_GUIDELINES.md`; database structure belongs in `docs/database/schema.md`.

Do not invent behavior where a rule is undefined. Clarify consequential product decisions before implementation.

## 1. Application Statuses
The defined statuses are:
`wishlist`, `applied`, `interview`, `offer`, `accepted`, `declined`, `rejected`, `ghosted`, `archived`.

### Allowed transitions

| Current status | Allowed next status |
|---|---|
| `wishlist` | `applied`, `archived` |
| `applied` | `interview`, `rejected`, `ghosted`, `archived` |
| `interview` | `offer`, `rejected`, `ghosted` |
| `offer` | `accepted`, `declined` |
| `rejected` | `applied` (re-application only) |
| `ghosted` | `applied` (re-application only) |
| `archived` | `applied` (re-application only) |
| `accepted` | No transition defined |
| `declined` | No transition defined |

Any transition not listed is invalid.

### Lifecycle invariants
- An application cannot move directly from `wishlist` to `interview` or `offer`.
- `applied_at` must exist before an application can progress from `applied` to a later stage.
- Moving from `rejected`, `ghosted`, or `archived` to `applied` represents a new application attempt.
- `accepted` and `declined` are terminal under the currently defined rules.
- A status change must be validated; it is not an unrestricted field update.

### Creating an application
A new application starts as either `wishlist` or `applied`. Creating it as `applied` records an `application_submitted` activity, which sets `applied_at`.

### Changing status
A status change is a single trusted operation: it validates the transition, updates the status, and records a `status_changed` activity in the same transaction. The database rejects any direct status update outside the transition graph above.

### Re-application
Re-application is permitted from `rejected`, `ghosted`, and `archived` to `applied`. It is a separate operation, not an in-place status edit:
- It creates a new application row with the same company and role, status `applied`, and `previous_application_id` set to the earlier attempt.
- It records an `application_submitted` activity for the new attempt.
- The earlier attempt, its status, dates, and child history remain unchanged.
- It runs the duplicate guard like any other creation.
- Only the latest attempt in a chain can be re-applied from, so each attempt has at most one later attempt and history stays linear.

## 2. Follow-up Due Indicator
An application is due for follow-up:
- Seven calendar days after `applied_at`.
- Only while its status is `applied`.
- Only if no employer/recruiter response has been logged for the current attempt.

This is an indicator/reminder only. It does not automatically change status to `ghosted`. A user's own outbound follow-up (`follow_up_sent`) is not an employer response. Only an `employer_response` activity on the same attempt counts as a response.

Boundary: in the user's timezone, the follow-up is due when today's local calendar date is on or after the local date of `applied_at` plus 7 days.

## 3. Stale Application / Auto-Ghosted Indicator
An application is considered stale when:
- Its status is `applied` or `interview`; and
- 21 calendar days have passed since `last_activity_at`.

This is an indicator or suggested action only. It does not automatically change the status to `ghosted`; the user decides whether to do so.

Boundary: in the user's timezone, the application is stale when today's local calendar date is on or after the local date of `last_activity_at` plus 21 days.

## 4. Duplicate Application Guard
Warn about a potential duplicate when all conditions hold:
1. Same `user_id`.
2. Company names match after normalization (trim leading/trailing whitespace, then lowercase).
3. Role titles match after normalization (trim leading/trailing whitespace only; comparison is case-sensitive).
4. Existing record was created within the preceding 30 days, using that attempt row's `created_at`.
5. Existing record has an active status.

Do not add fuzzy matching, punctuation removal, accent folding, abbreviation expansion, or other transformations without approval.

Active statuses for duplicate detection: `wishlist`, `applied`, `interview`, `offer`.

Records in `accepted`, `declined`, `rejected`, `ghosted`, or `archived` do not trigger this guard.

The guard warns and allows the user to explicitly confirm proceeding; it is not an unconditional hard block. It must be scoped to the authenticated user. Interpret the lookback as a rolling 30-day period unless explicitly revised, and test its boundary.

## 5. Activity and Last Activity
Activity history records meaningful events and their timestamps. `last_activity_at` represents the most recent recorded activity for the attempt.

| Type | Recorded by | Meaning |
|---|---|---|
| `application_submitted` | System (create as applied, re-apply) | The attempt was submitted; sets `applied_at` once |
| `status_changed` | System (status change) | The status changed |
| `interview_scheduled` | System (interview created) | An interview was scheduled |
| `interview_completed` | System (interview marked completed) | An interview was completed |
| `employer_response` | User | The employer or recruiter responded |
| `follow_up_sent` | User | The user followed up |
| `note` | User | Free-form note |

- Every recorded activity, including a `note`, updates `last_activity_at` to the later of its current value and the activity's `occurred_at`. A backdated activity never lowers it.
- `employer_response` is the only activity type that counts as an employer response.
- Users may log only `employer_response`, `follow_up_sent`, and `note`. System types are created only by the operations listed above.
- A user-logged activity may be backdated. It may not be more than 5 minutes in the future.
- Activities cannot be edited or deleted.

## 6. Interviews and Offers
- Interview status indicates progress to an interview stage.
- Offer status indicates that an offer has been received.
- `accepted` and `declined` represent the user's decision on an offer.
- `offer` may transition to `accepted` or `declined`.
- No further transitions out of `accepted` or `declined` are currently defined.

Interview and offer fields are defined in `docs/database/schema.md`. The existence of a field does not imply additional business behavior.

- Creating an interview records an `interview_scheduled` activity; marking an interview completed records `interview_completed`. Neither changes the application's status.
- Recording an offer does not change the application's status.
- Offer amounts are non-negative with at most two decimals. When a salary or bonus amount is entered, a currency code (three letters, ISO 4217 format) is required so amounts are never shown without a currency. Currencies are never converted. `expires_at` may not be earlier than `offered_at`.
- When an application moves from `offer` to `accepted` or `declined`, `decision_at` is set on its most recent offer (by `created_at`) if that offer has no `decision_at` yet.
- Interviews and offers cannot be deleted; an interview that will not happen uses the `cancelled` outcome.

## 7. Archiving
- `wishlist` and `applied` may transition to `archived`.
- An archived record may be re-applied to by transitioning to `applied`.
- Archiving changes lifecycle status; it does not delete the record.
- Do not hard-delete records as a substitute for archiving.

Whether other statuses may be archived and whether permanent deletion is supported are unresolved.

## 8. Date and Calendar Interpretation
- Follow-up and stale thresholds use calendar days, not business days.
- Calculations and display must use a consistent date/time interpretation.
- Do not mix browser-local, server and database time in a way that produces inconsistent boundaries.
- The authoritative timezone is the user's `profiles.timezone` (default `Asia/Manila`). Timestamps are stored as absolute instants; day thresholds compare local calendar dates in that timezone, as defined in sections 2 and 3.

Test the day before, exact threshold, and day after each threshold.

## 9. Data Integrity and Authorization
Every application and related record belongs to an authenticated user. Users must not read or modify another user's records. Enforce authorization and domain rules in trusted server-side operations and, where appropriate, database constraints. Client-side validation is not a security boundary.

## 10. Unresolved Product Decisions
Do not silently decide:
1. Whether statuses other than `wishlist` and `applied` may be archived.
2. Whether permanent deletion is supported and how related records are handled.
3. Whether any backward transitions beyond those listed are allowed.

Resolve these before implementing dependent behavior.

Resolved on 2026-12-21: re-application persistence (section 1), employer-response classification and `last_activity_at` updates (section 5), timezone and calendar boundaries (sections 2, 3, 8), interview and offer fields (section 6), and duplicate lookback basis (section 4).

## 11. Application Details
Approved 2026-12-22 (`APPLICATION_DETAILS_PLAN.md`, D1–D8). Each application attempt may record:

- **Source**: where the job was found. Exactly one of LinkedIn, Indeed, Mynimo, Glassdoor, JobStreet, Company website, Referral, Other. Optional.
- **Job posting link**: an absolute `http://` or `https://` link, at most 2048 characters. Optional. Other schemes and relative links are rejected.
- **Priority**: High, Medium, or Low. Optional, with no default; applications created before this feature have none.
- **Notes**: free text up to 5000 characters, line breaks kept. Optional.
- **Resume**: one resume from the user's resume library. Optional.

Rules:
- An unknown source or priority is rejected with an error, never silently dropped.
- Editing any of these details is not an activity. It records no activity and does not change `last_activity_at`.
- Re-applying copies source, job link, and priority to the new attempt. Notes and resume start empty.
- The job link is not part of duplicate detection (section 4 is unchanged).

### Resumes
- Resumes are kept in a per-user library. A resume can be uploaded and deleted only; it cannot be renamed, edited, or replaced.
- Accepted files: PDF and Word (.docx), up to 5 MB. The type is decided from the file content; a file whose content does not match its extension is rejected.
- Files are stored privately and downloaded only through short-lived links for their owner.
- Deleting a resume requires explicit confirmation and removes the file. Applications that used it keep showing its file name, marked as deleted, without a download.
- A deleted resume cannot be newly chosen for an application. An application that already uses it keeps it when other details are edited, until the user chooses another resume or none.

## 12. Companies
Approved 2026-12-22 (`APPLICATION_DETAILS_PLAN.md`, D9–D13). Supersedes roadmap decision D12 (read-only derived companies view).

- A company has a required name and optional website, LinkedIn page, industry, location, background summary, and logo.
- Every application is linked to exactly one company. Saving an application links it to the user's company whose name matches after trimming and lowercasing (the same normalization as the duplicate rule, section 4), or creates a company with just that name. Applications that existed before this feature were linked the same way, with each company named as in its most recently created application.
- A user cannot have two companies whose names match after trimming and lowercasing. Merging companies is not supported.
- Renaming a company renames it on every linked application at the same time. Duplicate detection then uses the new name.
- Changing an application's company name links it to the matching (or a new) company. The previous company is kept, even with no applications left.
- A company can be deleted only when no application is linked to it, after explicit confirmation. Deleting it also removes its logo. This does not resolve whether applications can be deleted (section 10).
- Logos are PNG, JPEG, or WebP up to 1 MB, decided from the file content. SVG is not accepted.

## 13. Profile Photo
Approved 2026-12-23 (`PROFILE_PHOTO_PLAN.md`, P1–P5).

- A user has at most one profile photo. It is uploaded, replaced, and removed on the Profile page; uploading a photo makes it the user's photo immediately.
- Photos are PNG, JPEG, or WebP up to 2 MB, decided from the file content. SVG is not accepted. Photos are not cropped or resized; they are shown in a circle, cropped to the centre.
- The photo replaces the initials in the sidebar account button and the Profile page header. Without a photo, or when it can't be loaded, the initials are shown.
- Replacing or removing a photo deletes the previous file. Removing requires explicit confirmation.
- Photos are stored privately and shown only to their owner through short-lived links.

## 14. Application tags

Approved 2026-12-31 (TAG_FEATURE_PLAN.md, D1–D8).

- Built-ins are shared and read-only. Work arrangement, work schedule, employment type and benefits are browsing groups. All combinations are allowed.
- Custom tags are private to their owner. Only Settings supports creation, rename, recoloring and confirmed deletion. Names are trimmed, 1–30 characters and case-insensitively unique against built-ins and that owner's other tags. Colors are blue, green, amber and slate.
- Each attempt can have zero or more distinct tags. Archiving keeps assignments. Re-application copies assignments once, after which selections are independent. Renaming or recoloring changes the shared label on all assigned attempts.
- Usage counts include all the viewer's attempts, including archived ones. Confirm deletion with name and count. Deleting a custom tag removes only that tag and its assignments.
- Tag changes never create activity or alter status, reminders, duplicate detection, source or priority.
- The list matches any selected tag together with all other active filters. An empty selection adds no restriction. Display up to three badges ordered by group and name, with a link to remaining tags. Details show all tags.
