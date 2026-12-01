import { useCallback, useState } from 'react';
import { autoAllocate, transitionRoom } from '../api/endpoints';
import type { RoomAction } from '../api/types';

export function useRoomActions(input: { onDone: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (job: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await job();
      await input.onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  }, [input]);

  const perform = useCallback((arg: { roomId: string; action: RoomAction }) => run(() => transitionRoom(arg)), [run]);
  const allocate = useCallback(() => run(autoAllocate), [run]);
  return { busy, error, perform, allocate };
}
