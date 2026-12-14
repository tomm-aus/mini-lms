import { useEffect, useState } from "react";

/** Follows a value once it stops changing, to avoid a request per keystroke. */
export function useDebouncedValue<T>(value: T, delayInMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayInMs);
    return () => clearTimeout(timer);
  }, [value, delayInMs]);

  return debounced;
}
