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

### Re-application
Re-application is permitted from `rejected`, `ghosted`, and `archived` to `applied`. Previous attempt history must not be silently erased. Whether attempts are represented by a separate attempt entity or another model is unresolved; decide this before implementation. Do not overwrite dates or history in a way that makes an earlier attempt disappear.

## 2. Follow-up Due Indicator
An application is due for follow-up:
- Seven calendar days after `applied_at`.
- Only while its status is `applied`.
- Only if no employer/recruiter response has been logged for the current attempt.

This is an indicator/reminder only. It does not automatically change status to `ghosted`. A user's own outbound follow-up is not an employer response. The precise activity types that qualify as a response must be defined before implementation.

## 3. Stale Application / Auto-Ghosted Indicator
An application is considered stale when:
- Its status is `applied` or `interview`; and
- 21 calendar days have passed since `last_activity_at`.

This is an indicator or suggested action only. It does not automatically change the status to `ghosted`; the user decides whether to do so.

## 4. Duplicate Application Guard
Warn about a potential duplicate when all conditions hold:
1. Same `user_id`.
2. Company names match after normalization.
3. Role titles match after normalization.
4. Existing record was created within the preceding 30 days.
5. Existing record has an active status.

Normalization consists only of trimming leading/trailing whitespace and converting to lowercase. Do not add fuzzy matching, punctuation removal, accent folding, abbreviation expansion, or other transformations without approval.

Active statuses for duplicate detection: `wishlist`, `applied`, `interview`, `offer`.

Records in `accepted`, `declined`, `rejected`, `ghosted`, or `archived` do not trigger this guard.

The guard warns and allows the user to explicitly confirm proceeding; it is not an unconditional hard block. It must be scoped to the authenticated user. Interpret the lookback as a rolling 30-day period unless explicitly revised, and test its boundary.

## 5. Activity and Last Activity
Activity history records meaningful events and their timestamps. `last_activity_at` represents the most recent relevant activity for the application/attempt. When qualifying activity is recorded, update it consistently.

The exact activity taxonomy, which activities update `last_activity_at`, and which qualify as an employer response remain unresolved. Do not infer these semantics from UI labels or example activity names.

## 6. Interviews and Offers
- Interview status indicates progress to an interview stage.
- Offer status indicates that an offer has been received.
- `accepted` and `declined` represent the user's decision on an offer.
- `offer` may transition to `accepted` or `declined`.
- No further transitions out of `accepted` or `declined` are currently defined.

The exact interview and offer fields are schema/product decisions. The existence of a field does not imply additional business behavior.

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
- The authoritative timezone and whether each rule uses date-only values or timestamps must be decided and documented before production implementation.

Test the day before, exact threshold, and day after each threshold.

## 9. Data Integrity and Authorization
Every application and related record belongs to an authenticated user. Users must not read or modify another user's records. Enforce authorization and domain rules in trusted server-side operations and, where appropriate, database constraints. Client-side validation is not a security boundary.

## 10. Unresolved Product Decisions
Do not silently decide:
1. How re-application attempts are persisted while retaining history.
2. Which activity types qualify as employer responses.
3. Which activity types update `last_activity_at`.
4. The authoritative timezone and exact calendar-boundary semantics.
5. Whether statuses other than `wishlist` and `applied` may be archived.
6. Whether permanent deletion is supported and how related records are handled.
7. Whether any backward transitions beyond those listed are allowed.
8. The final required interview and offer fields.
9. Whether duplicate lookback uses record creation date or current-attempt start date after re-application.

Resolve these before implementing dependent behavior.
