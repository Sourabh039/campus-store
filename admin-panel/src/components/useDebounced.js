// Waits until the user stops typing before using the value (so we don't call the API on every key).
//   const search = useDebounced(searchText, 400);
import { useEffect, useState } from 'react';

export default function useDebounced(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
