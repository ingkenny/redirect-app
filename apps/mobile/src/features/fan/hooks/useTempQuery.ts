import { useCallback, useEffect, useRef, useState } from 'react';

export type TempQueryResult<T> = {
  data: T | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
};

/**
 * TEMP: there is no QueryClientProvider in app/_layout.tsx yet (Rares), so fan hooks cannot call useQuery.
 * Same return shape as useQuery; swap the body of each hook to useQuery({ queryKey: ['fan', ...], queryFn }).
 */
export function useTempQuery<T>(queryFn: () => Promise<T>, deps: readonly unknown[] = []): TempQueryResult<T> {
  const [data, setData] = useState<T | undefined>();
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [nonce, setNonce] = useState(0);
  const fnRef = useRef(queryFn);
  fnRef.current = queryFn;

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    fnRef
      .current()
      .then((d) => alive && setData(d))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e : new Error(String(e))))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce, ...deps]);

  const refetch = useCallback(() => setNonce((n) => n + 1), []);
  return { data, isLoading, error, refetch };
}
