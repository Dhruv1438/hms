import { cleaningMinutes } from '../api/types';
import type { Housekeeper, Room } from '../api/types';

type Props = { rooms: Room[]; staff: Housekeeper[] };

const PIXELS_PER_MINUTE_PERCENT = 100 / 480;

export function WorkloadBars({ rooms, staff }: Props) {
  if (staff.length === 0) return <p className="muted">No housekeepers on record.</p>;
  return (
    <>
      {staff.map((h) => {
        const minutes = rooms
          .filter((r) => r.assigneeId === h.id && (r.status === 'dirty' || r.status === 'in_progress'))
          .reduce((sum, r) => sum + cleaningMinutes[r.tier], 0);
        return (
          <div className="bar-row" key={h.id}>
            <span>{h.username}</span>
            <div className="bar" style={{ width: `${Math.min(100, minutes * PIXELS_PER_MINUTE_PERCENT)}%` }} />
            <span className="muted">{minutes} min</span>
          </div>
        );
      })}
    </>
  );
}
