import type { RoomStatus } from '../api/types';

type Props = { status: RoomStatus };

export function StatusBadge({ status }: Props) {
  return <span className={`badge ${status}`}>{status.replace('_', ' ')}</span>;
}
