import type { ServiceFailure } from '@/services/application-service';

/** Plain-language messages for service failures. Raw database errors never reach the UI. */
export const failureMessages: Record<ServiceFailure, string> = {
  'not-found': 'This application no longer exists, or you don’t have access to it.',
  'invalid-transition': 'That change isn’t allowed from the current status. Refresh the page to see the latest status.',
  'applied-date-required': 'This application has no submission date, so it can’t move past Applied.',
  'already-reapplied': 'A newer attempt already exists. Re-apply from the latest attempt instead.',
  'invalid-tag': 'A tag is no longer available. Remove it or refresh the page and review your selection.',
  'invalid-resume': 'Choose a resume from the list. Deleted resumes can’t be selected.',
  failed: 'We couldn’t save your change. Please try again.',
};

export const signedOutMessage = 'Your session has ended. Sign in again to continue.';
