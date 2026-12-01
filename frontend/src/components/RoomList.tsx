import type { ReactNode } from 'react';
import type { Room } from '../api/types';
import type { RoomsState } from '../hooks/useRooms';
import { StatusBadge } from './StatusBadge';

type Props = {
  state: RoomsState;
  emptyText: string;
  select: (room: Room) => boolean;
  renderActions: (room: Room) => ReactNode;
};

// Handles loading / error / empty / success for a filtered list of rooms.
export function RoomList({ state, emptyText, select, renderActions }: Props) {
  if (state.status === 'loading') return <p className="muted">Loading rooms…</p>;
  if (state.status === 'error') return <p className="error" role="alert">{state.message}</p>;
  const rooms = state.rooms.filter(select);
  if (rooms.length === 0) return <p className="muted">{emptyText}</p>;
  return (
    <>
      {rooms.map((room) => (
        <div className="card" key={room.id}>
          <div>
            <div className="room-title"><strong>Room {room.roomNumber}</strong> <span className="muted">floor {room.floor} · {room.tier}</span>{room.priority && <span className="urgent"> · URGENT</span>}</div>
            <StatusBadge status={room.status} />
          </div>
          <div className="actions">{renderActions(room)}</div>
        </div>
      ))}
    </>
  );
}
