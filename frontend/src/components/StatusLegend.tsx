import { roomStatuses } from '../api/types';

export function StatusLegend() {
  return (
    <div className="legend" aria-label="Room status legend">
      {roomStatuses.map((status) => (
        <span className="legend-item" key={status}><span className={`swatch ${status}`} />{status.replace('_', ' ')}</span>
      ))}
    </div>
  );
}
