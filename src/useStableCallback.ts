import { useCallback, useLayoutEffect, useRef } from 'react';

/**
 * A function with a stable identity that always calls the latest `fn`. Worklets can hand it to
 * `scheduleOnRN` without re-creating gestures or frame callbacks when the prop changes.
 */
export function useStableCallback<A extends unknown[]>(
  fn: ((...args: A) => void) | undefined
) {
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  return useCallback((...args: A) => {
    ref.current?.(...args);
  }, []);
}
