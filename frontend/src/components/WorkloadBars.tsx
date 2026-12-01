import { cleaningMinutes } from '../api/types';
import type { Housekeeper, Room } from '../api/types';

type Props = { rooms: Room[]; staff: Housekeeper[] };

const PERCENT_PER_MINUTE = 100 / 480;

export function WorkloadBars({ rooms, staff }: Props) {
  if (staff.length === 0) return <p className="muted">No housekeepers on record.</p>;
  return (
    <div className="panel">
      {staff.map((h) => {
        const minutes = rooms
          .filter((r) => r.assigneeId === h.id && (r.status === 'dirty' || r.status === 'in_progress'))
          .reduce((sum, r) => sum + cleaningMinutes[r.tier], 0);
        return (
          <div className="bar-row" key={h.id}>
            <span className="bar-name">{h.fullName}</span>
            <div className="bar-track"><div className="bar" style={{ width: `${Math.min(100, minutes * PERCENT_PER_MINUTE)}%` }} /></div>
            <span className="muted bar-value">{minutes} min</span>
          </div>
        );
      })}
    </div>
  );
}
