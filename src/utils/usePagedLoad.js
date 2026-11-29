import { useCallback, useEffect, useRef } from "react";

// Loads a paged table once per change.
// - page or `extra` changes → load()
// - filters change on page 1 → load()
// - filters change on a later page → only go back to page 1 (that page change loads once)
// Before, a separate "reset to page 1" effect made every filter change load twice.
export default function usePagedLoad(load, { page, setPage, filters, extra = [] }) {
  const key = JSON.stringify(filters);
  const prevKey = useRef(key);

  useEffect(() => {
    if (prevKey.current !== key) {
      prevKey.current = key;
      if (page !== 1) {
        setPage(1);
        return;
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, page, ...extra]);
}

// Ignore late answers from older requests (a slow earlier filter must not
// overwrite the rows of the newest one).
//   const isLatest = nextRequest();  ...  .then((res) => { if (!isLatest()) return; ... })
export function useLatestRequest() {
  const ref = useRef(0);
  return useCallback(() => {
    const id = ++ref.current;
    return () => id === ref.current;
  }, []);
}
