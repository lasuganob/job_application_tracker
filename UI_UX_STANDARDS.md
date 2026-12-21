# UI/UX Standards

## 1. Purpose and authority

These standards govern all user-facing interfaces of the Job Application Tracker (Next.js App Router, TypeScript, Tailwind CSS and Supabase). MUST denotes a requirement; SHOULD denotes a default that may be deviated from with documented justification.

Read this document alongside `AGENTS.md`, `IMPLEMENTATION_GUIDELINES.md`, `docs/domain/business_logic.md` and `docs/database/schema.md`. Domain and database documents govern business behavior and persistence; this document governs presentation and interaction. Report conflicts before implementation. Never invent business rules to satisfy a UI requirement.

## 2. Design principles

- MUST prioritize clarity, consistency, accessibility and predictable behavior.
- MUST reuse existing components and tokens before creating new ones.
- SHOULD favor progressive disclosure, concise copy and minimal visual clutter.
- MUST preserve user input when recoverable errors occur.
- MUST NOT introduce UI libraries, fonts, icon sets or global styling conventions without owner approval.

## 3. Universal design system

### 3.1 Theme

- Support Light, Dark and System preferences; default to System when no preference exists.
- Persist the preference locally across reloads. Cross-device synchronization requires separate approval and schema support.
- Apply the resolved theme globally, including dialogs, menus, charts, forms and loading states.
- Respond to OS theme changes while System is selected.
- Avoid theme flashes and hydration mismatches; use an SSR-compatible initialization strategy.
- Use semantic CSS variables integrated with the installed Tailwind version. Do not assume a particular Tailwind configuration format.
- Do not scatter hardcoded colors throughout feature components.

### 3.2 Semantic tokens

| Token | Purpose |
| --- | --- |
| `background`, `foreground` | Page background and primary text |
| `surface`, `surface-foreground` | Cards and elevated content |
| `muted`, `muted-foreground` | Secondary surfaces and text |
| `border`, `input` | Boundaries and input outlines |
| `primary`, `primary-foreground` | Primary actions |
| `secondary`, `secondary-foreground` | Secondary actions |
| `accent`, `accent-foreground` | Interactive emphasis |
| `success`, `success-foreground` | Successful outcomes |
| `warning`, `warning-foreground` | Attention and caution |
| `destructive`, `destructive-foreground` | Errors and destructive actions |
| `ring` | Visible keyboard focus |
| `skeleton` | Loading placeholders |

Define appropriate values in both themes. The approved palette (2026-12-21) lives in `src/app/globals.css`: each token is a CSS `light-dark()` pair, every foreground/background pair meets WCAG AA in both themes, and `--input` is the input outline color. Font family, shadows and radius values remain subject to owner approval. Status tokens MUST be separate from general action tokens.

### 3.3 Application status presentation

| Status | Suggested color family | Display label |
| --- | --- | --- |
| wishlist | Neutral | Wishlist |
| applied | Blue | Applied |
| interview | Purple | Interview |
| offer | Amber | Offer |
| accepted | Green | Accepted |
| declined | Neutral | Declined |
| rejected | Red | Rejected |
| ghosted | Muted orange | Ghosted |
| archived | Gray | Archived |

Use one shared status badge mapping. Always display text; color alone is insufficient. Verify contrast in both themes. Status styling does not determine allowed transitions.

### 3.4 Typography and spacing

- Use a consistent font family and semantic heading hierarchy.
- Suggested type scale: 12px metadata, 14px secondary text, 16px body, 20px section heading, 24–32px page heading. Use rem equivalents and support zoom.
- Use a 4px spacing base: 4, 8, 12, 16, 20, 24, 32, 40, 48 and 64px. Exceptions require a functional reason.
- Use consistent border radii, elevation and icon sizing through shared tokens.
- Avoid fixed-height text containers that clip wrapped or enlarged content.

## 4. Layout and responsiveness

- Implement mobile-first layouts. Use the project's configured Tailwind breakpoints; default reference widths are 320, 640, 768, 1024 and 1280 CSS pixels.
- Maintain consistent page headers, navigation, content widths and gutters.
- Navigation must remain accessible on small screens; collapse it when necessary.
- Stack form fields and actions when horizontal space is insufficient.
- Tables may scroll within a labeled container or use a suitable mobile representation. Do not cause page-wide horizontal scrolling.
- Preserve essential actions and information at every viewport. Avoid hover-only controls.
- Test at 320, 375, 768, 1024 and 1440px, and at 200% browser zoom.

## 5. Shared components

Create shared primitives when needed by an approved feature, rather than implementing the entire catalog upfront.

| Component | Required behavior |
| --- | --- |
| Button / IconButton | Variants, disabled and pending states; accessible names |
| Input / Textarea / Select / Checkbox | Labels, descriptions, validation and focus |
| Dialog / ConfirmDialog | Accessible title, focus management and dismissal |
| DropdownMenu | Keyboard navigation and accessible triggers |
| Badge / StatusBadge | Consistent semantic labels and styles |
| Card / PageHeader | Consistent layout and hierarchy |
| Skeleton | Geometry matching expected content |
| Toast | Non-blocking feedback, accessible announcements |
| EmptyState / ErrorState | Contextual explanation and recovery action |
| DataTable / Pagination | Semantic headers, responsive behavior and accessible controls |
| StatusTimeline | Chronological, readable activity history |

Keep shared primitives domain-independent where practical. Domain-specific components may compose them. Use TypeScript props and native HTML semantics; avoid duplicate component variants and unnecessary client components.

## 6. UI states

### 6.1 Loading

- Use skeletons for initial page, card, list and table loading when expected geometry is known.
- Skeletons must approximate final content dimensions and minimize layout shift.
- Use Next.js `loading.tsx` or appropriately scoped Suspense boundaries where suitable.
- Mark loading regions with `aria-busy` where appropriate; hide decorative skeleton shapes from assistive technology and provide an accessible loading message.
- Use subtle animation that stops under `prefers-reduced-motion`.
- Use an inline spinner or pending label for button-triggered mutations; prevent duplicate submissions.
- Preserve existing content during background refresh when safe. Do not replace the entire page with a skeleton for a small update.
- Never add artificial loading delays. Every loading state must resolve to content, empty state or error state.

### 6.2 Empty states

Distinguish first-use emptiness, no search/filter matches and unavailable optional information. Explain the state and provide an appropriate action (e.g., Add application or Clear filters). Do not show a misleading empty state while loading or after a failed fetch.

### 6.3 Errors

Provide plain-language errors and actionable recovery. Use inline errors for fields, section-level errors for partial failures, and route-level error boundaries for unrecoverable rendering failures. Offer retry when safe. Never expose stack traces, credentials, raw SQL or sensitive server responses. Preserve entered data whenever possible.

### 6.4 Success and feedback

Confirm successful mutations only after the server confirms them, unless an explicitly approved optimistic pattern is used. Use concise toasts for routine feedback and inline confirmation for important outcomes. Avoid duplicate notifications. Critical errors must not rely on transient toasts alone.

## 7. Forms and data entry

- Use persistent labels, clear required indicators and helpful examples. Placeholders are not labels.
- Validate against documented domain and schema constraints on the server; client validation improves UX but is not authoritative.
- Associate error messages with their fields and focus the first invalid field or error summary after failed submission.
- Preserve input on failure and prevent duplicate submissions while pending.
- Use appropriate input types, autocomplete attributes and keyboard modes.
- Clearly distinguish optional and required fields. Never silently fabricate defaults for business data.
- Warn before discarding meaningful unsaved changes where feasible.
- Display dates consistently and avoid timezone-induced shifts for calendar dates. Locale and timezone preferences must not silently change domain calculations.
- Display compensation with explicit currency and pay period; never silently convert currencies.

## 8. Accessibility

Target WCAG 2.2 AA for all user-facing functionality.

- Use semantic landmarks, heading order, native controls and meaningful accessible names.
- Support keyboard navigation, logical focus order and visible, unobscured focus indicators.
- Ensure normal text contrast of at least 4.5:1, large text 3:1, and applicable non-text UI contrast 3:1.
- Aim for 44 × 44 CSS pixel touch targets; meet WCAG 2.2 AA target-size requirements (24 × 24 CSS pixels or applicable exceptions).
- Provide text alternatives for meaningful images; hide decorative icons from assistive technology.
- Do not communicate information solely through color, position, animation or hover.
- Announce important asynchronous updates without excessive live-region noise.
- Modal dialogs must manage focus, support Escape where safe, and restore focus to the trigger on close.
- Respect reduced-motion preferences and support text resizing and reflow.
- Verify with keyboard testing, automated accessibility checks when available, and manual screen-reader checks for critical flows. Automated checks alone do not establish conformance.

## 9. Interaction patterns

- Use one visually dominant primary action per logical section where practical.
- Use secondary buttons for alternatives and destructive styling only for destructive operations.
- Confirm irreversible or high-impact operations; describe consequences and name the action explicitly. Do not invent delete functionality if the domain does not authorize it.
- Use dialogs for focused short tasks; prefer dedicated pages for complex workflows.
- Preserve search, filters, sort and pagination where practical; use URL state for shareable views when appropriate and avoid exposing sensitive data in URLs.
- Provide clear active filters, reset controls, sort indicators and result counts when available.
- Use stable row identifiers and accessible row actions. Do not make entire rows the only means of navigation.
- Avoid optimistic updates for status transitions and other consequential mutations unless rollback and conflict handling are explicitly approved.

## 10. Job Application Tracker-specific UX

### 10.1 Status and transitions

Render statuses through the shared mapping. Offer only transitions permitted by `docs/domain/business_logic.md`; enforce them on the server. Explain unavailable actions when helpful. Do not bypass application-date requirements or infer a new transition from the visual workflow.

### 10.2 Application history

Show meaningful activity entries in a consistent chronological order (newest first by default), with readable timestamps and event labels. Preserve historical records according to the schema and domain rules. Re-application behavior must follow the approved specification; do not silently overwrite prior attempts or create unsupported records.

### 10.3 Follow-ups and stale applications

Show follow-up due dates and stale indicators using the documented business rules (7 calendar days after application without an employer response; 21 calendar days of inactivity for eligible statuses). Use text and semantic indicators. Distinguish a stale suggestion from a persisted Ghosted status; do not automatically mutate records unless explicitly authorized by the domain specification.

### 10.4 Duplicate applications

When the documented duplicate rule is triggered, identify the potential duplicate and provide a way to review it. Follow the approved warn/block and confirmation behavior. Do not silently create duplicates or override server validation.

### 10.5 Interviews and offers

Present interview schedules, outcomes and offer details in clearly labeled sections. Display timezones where relevant and explicit compensation currency and period. Distinguish missing information from zero values. Only expose actions supported by the domain and schema.

### 10.6 Dashboard and application lists

Use consistent status badges, meaningful metric labels and explicit date ranges. Derive counts from authorized records and documented definitions. Distinguish zero results from failed or incomplete queries. Provide accessible text equivalents for charts. Do not invent metrics or analytics definitions.

## 11. Motion

Use motion sparingly for feedback and orientation. Suggested transition duration is 150–250ms. Avoid decorative continuous animations, excessive movement and animations that delay interaction. Respect reduced-motion preferences; use immediate state changes or subtle non-motion alternatives.

## 12. Performance and privacy

- Prefer Server Components for server-renderable content and Client Components only where interaction requires them.
- Scope loading boundaries and fetch only data required by the view.
- Paginate or otherwise bound large datasets when needed; avoid unnecessary dependencies and network requests.
- Avoid layout shifts and redundant re-renders; optimize images when present.
- Never expose service-role keys, other users' records or sensitive diagnostic data. UI visibility is not authorization; enforce access through server checks and Supabase RLS.
- Do not introduce caching that could leak private data between users.

## 13. UI verification checklist

Before declaring a UI change complete, verify applicable items and report failures or untested items explicitly.

- [ ] Existing tokens and shared components reused; no unauthorized dependencies.
- [ ] Light, Dark and System themes work without hydration errors.
- [ ] Layout works at representative mobile, tablet and desktop widths.
- [ ] Loading, empty, error, success and pending states are handled where applicable.
- [ ] Forms validate correctly and preserve input on recoverable errors.
- [ ] Keyboard navigation, focus, labels, contrast and reduced motion verified.
- [ ] Statuses, transitions, follow-ups and duplicate behavior match domain rules.
- [ ] Server authorization and RLS are not bypassed.
- [ ] No new console errors or avoidable layout shifts.
- [ ] Relevant lint, type-check, build and available tests run using existing project scripts.
- [ ] Manual checks and remaining limitations reported; no unperformed test claimed as passed.

## 14. Implementation priorities and change control

1. Foundation: theme, tokens, layout, accessibility and shared primitives needed by the current feature.
2. Core UX: loading, empty, error, forms, feedback and domain-specific workflows.
3. Enhancements: approved motion, optimistic interactions and advanced data views.

Implement incrementally within the requested scope. Do not redesign unrelated screens, install dependencies, change schema, alter domain rules or introduce new global conventions without explicit approval. If a requirement is ambiguous or conflicts with another specification, report the conflict and request a decision before implementing the affected behavior.

Update this document only when an approved standard changes. Record notable implemented changes in `CHANGELOG.md` under Unreleased; do not assign a release version automatically.
