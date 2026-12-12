import { isRedirectApiError } from '@redirect/shared';

/** RedirectApiError messages are safe to show; anything else gets a generic message. */
export function getErrorMessage(error: unknown): string {
  if (isRedirectApiError(error)) return error.message;
  return 'Something went wrong. Please try again.';
}
