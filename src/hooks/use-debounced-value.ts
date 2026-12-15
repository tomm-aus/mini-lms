import { useEffect, useState } from "react";

/**
 * Gives the value after it stops changing. Thus there is no request for each
 * key that the user pushes.
 */
export function useDebouncedValue<T>(value: T, delayInMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayInMs);
    return () => clearTimeout(timer);
  }, [value, delayInMs]);

  return debounced;
}
