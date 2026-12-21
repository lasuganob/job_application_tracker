/**
 * Logs a failed operation with its SQLSTATE/PostgREST code only. Never logs request data,
 * user content, or tokens.
 */
export function logServiceFailure(scope: string, operation: string, error: unknown) {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : 'unknown';
  console.error(`[${scope}] ${operation} failed (code ${code})`);
}
