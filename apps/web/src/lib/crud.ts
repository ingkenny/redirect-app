'use client';
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { CrudApi } from '@redirect/shared';
import { errorMessage } from './format';

/**
 * Save / delete mutations for one admin.* CRUD namespace, with toasts and cache refresh.
 * Note: upsert replaces the whole row on the server, so callers always send every field.
 */
export function useCrud<T, Input, Key = string>(
  crud: CrudApi<T, Input, Key>,
  queryKey: QueryKey,
  opts: { saved: (item: T, input: Input) => string; removed: string; alsoRefresh?: QueryKey[]; onSaved?: (item: T) => void; onRemoved?: () => void },
) {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey });
    for (const k of opts.alsoRefresh ?? []) qc.invalidateQueries({ queryKey: k });
  };
  const save = useMutation({
    mutationFn: (input: Input) => crud.upsert(input),
    onSuccess: (item, input) => {
      refresh();
      toast.success(opts.saved(item, input));
      opts.onSaved?.(item);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (key: Key) => crud.remove(key),
    onSuccess: () => {
      refresh();
      toast.success(opts.removed);
      opts.onRemoved?.();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return { save, remove };
}

/** First zod issue per top-level field, for showing errors next to inputs. */
export function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? '');
    if (k && !out[k]) out[k] = i.message;
  }
  return out;
}
