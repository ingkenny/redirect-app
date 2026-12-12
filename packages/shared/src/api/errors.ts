export type RedirectApiErrorCode =
  | 'not_authenticated'
  | 'not_found'
  | 'forbidden'
  | 'invalid_input'
  | 'invalid_invite_code'
  | 'network'
  | 'not_implemented'
  | 'unknown';

/** The only error type the api throws. `message` is safe to show in the UI. */
export class RedirectApiError extends Error {
  readonly code: RedirectApiErrorCode;
  readonly cause?: unknown;

  constructor(message: string, code: RedirectApiErrorCode = 'unknown', cause?: unknown) {
    super(message);
    this.name = 'RedirectApiError';
    this.code = code;
    this.cause = cause;
  }
}

export function isRedirectApiError(error: unknown): error is RedirectApiError {
  return error instanceof RedirectApiError;
}

/** Wraps a Supabase / fetch error into a RedirectApiError with a readable message. */
export function toApiError(error: unknown, fallback: string): RedirectApiError {
  if (error instanceof RedirectApiError) return error;
  const raw =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : '';
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code: unknown }).code)
    : '';
  if (code === 'PGRST116') return new RedirectApiError(fallback, 'not_found', error);
  if (code === '42501') return new RedirectApiError("You don't have access to this.", 'forbidden', error);
  if (/fetch|network/i.test(raw)) {
    return new RedirectApiError('No connection. Check your internet and try again.', 'network', error);
  }
  return new RedirectApiError(raw ? `${fallback}: ${raw}` : fallback, 'unknown', error);
}
