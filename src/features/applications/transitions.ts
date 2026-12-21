import type { ApplicationStatus } from './application-status';

/**
 * In-place status transitions from business_logic.md section 1.
 * Re-application (rejected/ghosted/archived -> applied) is a separate operation that creates
 * a new attempt; see reapplyFromStatuses. The database mirrors this map in
 * public.is_allowed_status_transition.
 */
const transitionMap: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  wishlist: ['applied', 'archived'],
  applied: ['interview', 'rejected', 'ghosted', 'archived'],
  interview: ['offer', 'rejected', 'ghosted'],
  offer: ['accepted', 'declined'],
  rejected: [],
  ghosted: [],
  archived: [],
  accepted: [],
  declined: [],
};

export const reapplyFromStatuses = ['rejected', 'ghosted', 'archived'] as const satisfies readonly ApplicationStatus[];

export function allowedNextStatuses(status: ApplicationStatus): readonly ApplicationStatus[] {
  return transitionMap[status];
}

export function canTransition(from: ApplicationStatus, to: ApplicationStatus): boolean {
  return transitionMap[from].includes(to);
}

export function canReapply(status: ApplicationStatus): boolean {
  return reapplyFromStatuses.some((allowed) => allowed === status);
}

export type TransitionCheck =
  | { ok: true }
  | { ok: false; reason: 'invalid-transition' | 'applied-date-required' };

/** Full check for an in-place status change, including the applied_at invariant. */
export function checkStatusChange(
  application: { status: ApplicationStatus; appliedAt: string | null },
  to: ApplicationStatus,
): TransitionCheck {
  if (!canTransition(application.status, to)) return { ok: false, reason: 'invalid-transition' };
  if (application.status === 'applied' && to !== 'archived' && application.appliedAt === null) {
    return { ok: false, reason: 'applied-date-required' };
  }
  return { ok: true };
}
