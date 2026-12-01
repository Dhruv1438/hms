import type { Room } from '../api/types';

type Props = { rooms: Room[] };

export function FloorGrid({ rooms }: Props) {
  const floors = [...new Set(rooms.map((r) => r.floor))].sort((a, b) => a - b);
  return (
    <>
      {floors.map((floor) => (
        <section key={floor}>
          <h2>Floor {floor}</h2>
          <div className="floor-grid">
            {rooms.filter((r) => r.floor === floor).map((r) => (
              <div className={`tile ${r.status}`} key={r.id} title={r.status.replace('_', ' ')}>{r.roomNumber}</div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
