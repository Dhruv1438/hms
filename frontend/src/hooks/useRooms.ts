import { useCallback, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { fetchRooms } from '../api/endpoints';
import type { Room } from '../api/types';

export type RoomsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; rooms: Room[] };

// Server state lives here; live updates arrive as "rooms:changed" and trigger a refetch.
export function useRooms() {
  const [state, setState] = useState<RoomsState>({ status: 'loading' });

  const load = useCallback(async () => {
    try {
      setState({ status: 'success', rooms: await fetchRooms() });
    } catch (error) {
      setState({ status: 'error', message: error instanceof Error ? error.message : 'Could not load rooms' });
    }
  }, []);

  useEffect(() => {
    void load();
    const socket = io();
    socket.on('rooms:changed', () => { void load(); });
    return () => { socket.disconnect(); };
  }, [load]);

  return { state, reload: load };
}
