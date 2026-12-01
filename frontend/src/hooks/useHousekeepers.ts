import { useEffect, useState } from 'react';
import { fetchHousekeepers } from '../api/endpoints';
import type { Housekeeper } from '../api/types';

export function useHousekeepers(input: { refreshKey: unknown }) {
  const [staff, setStaff] = useState<Housekeeper[]>([]);
  useEffect(() => {
    let cancelled = false;
    void fetchHousekeepers().then((items) => { if (!cancelled) setStaff(items); }).catch(() => { if (!cancelled) setStaff([]); });
    return () => { cancelled = true; };
  }, [input.refreshKey]);
  return staff;
}
