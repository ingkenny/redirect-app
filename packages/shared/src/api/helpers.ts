// Small helpers shared by the api namespaces. Not exported from the package.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { z } from 'zod';
import type { AuthUser, Membership, UploadFile } from '../types/domain';
import { currentMembership, type MockStore } from '../mocks/store';
import { RedirectApiError } from './errors';

/** Validates input with a zod schema; throws a readable RedirectApiError. */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    const where = issue?.path.length ? `${issue.path.join('.')}: ` : '';
    throw new RedirectApiError(`${where}${issue?.message ?? 'Invalid input'}`, 'invalid_input', result.error);
  }
  return result.data;
}

export function requireMockUser(store: MockStore): AuthUser {
  if (!store.currentUser) throw new RedirectApiError('Please sign in first.', 'not_authenticated');
  return store.currentUser;
}

export function requireMockMember(store: MockStore): Membership {
  requireMockUser(store);
  const membership = currentMembership(store);
  if (!membership) throw new RedirectApiError('This is only available to the crew.', 'forbidden');
  return membership;
}

export function requireMockRole(store: MockStore, roles: Membership['role'][]): Membership {
  const membership = requireMockMember(store);
  if (!roles.includes(membership.role)) {
    throw new RedirectApiError("You don't have access to this.", 'forbidden');
  }
  return membership;
}

export function findOrThrow<T>(items: T[], predicate: (item: T) => boolean, what: string): T {
  const item = items.find(predicate);
  if (!item) throw new RedirectApiError(`${what} not found.`, 'not_found');
  return item;
}

/** Replaces the item matching `predicate` (or appends it) and returns the new array. */
export function upsertBy<T>(items: T[], item: T, predicate: (existing: T) => boolean): T[] {
  const index = items.findIndex(predicate);
  if (index === -1) return [...items, item];
  const copy = items.slice();
  copy[index] = item;
  return copy;
}

/** A displayable URL for a file "uploaded" in mock mode (only valid on the same device). */
export function mockFileUrl(file: UploadFile, fallbackLabel: string): string {
  if (typeof Blob !== 'undefined' && file instanceof Blob) {
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') return URL.createObjectURL(file);
    return `https://placehold.co/800x600/png?text=${encodeURIComponent(fallbackLabel)}`;
  }
  return (file as { uri: string }).uri;
}

/**
 * RLS hides rows instead of failing, so an update/delete the user may not do changes 0 rows.
 * Call on the rows returned by `.select()` after a write.
 */
export function requireWritten<T>(
  rows: T[] | null,
  what: string,
  code: 'forbidden' | 'not_found' = 'forbidden',
): T {
  const row = rows?.[0];
  if (!row) throw new RedirectApiError(`${what} not found, or you don't have access to it.`, code);
  return row;
}

/** The signed-in user's id from the stored session. */
export async function requireUserId(client: SupabaseClient): Promise<string> {
  const { data } = await client.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new RedirectApiError('Please sign in first.', 'not_authenticated');
  return id;
}

/**
 * Stand-in for a namespace whose Supabase implementation is not written yet.
 * Async functions reject with `not_implemented`; `subscribe*` functions return a no-op unsubscribe.
 */
export function notImplemented<T extends object>(namespace: string): T {
  return new Proxy({} as T, {
    get(_target, prop) {
      // Not a namespace function (await, JSON.stringify, dev tools...).
      if (typeof prop === 'symbol' || prop === 'then' || prop === 'toJSON') return undefined;
      const name = `${namespace}.${String(prop)}`;
      if (String(prop).startsWith('subscribe')) {
        return () => {
          console.warn(`[redirect] ${name} is not available on the real backend yet.`);
          return () => {};
        };
      }
      return () =>
        Promise.reject(
          new RedirectApiError(
            `${name} is not available on the real backend yet. Use mock mode for now.`,
            'not_implemented',
          ),
        );
    },
  });
}
