/** Maps Supabase Auth error codes for password updates to plain-language messages. */
export function passwordErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'weak_password':
      return 'That password isn’t strong enough. Use a longer password with a mix of characters.';
    case 'same_password':
      return 'Choose a password that’s different from your current one.';
    case 'reauthentication_needed':
      return 'For security, sign out and sign in again before changing your password.';
    case 'session_not_found':
    case 'session_expired':
      return 'Your session has ended. Sign in again to continue.';
    default:
      return 'We couldn’t change your password. Please try again.';
  }
}
