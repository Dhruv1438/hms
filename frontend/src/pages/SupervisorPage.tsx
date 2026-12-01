import { FloorGrid } from '../components/FloorGrid';
import { StatusLegend } from '../components/StatusLegend';
import { RoomList } from '../components/RoomList';
import { WorkloadBars } from '../components/WorkloadBars';
import { useHousekeepers } from '../hooks/useHousekeepers';
import { useRoomActions } from '../hooks/useRoomActions';
import { useRooms } from '../hooks/useRooms';

export default function SupervisorPage() {
  const { state, reload } = useRooms();
  const { busy, error, perform, allocate } = useRoomActions({ onDone: reload });
  const staff = useHousekeepers({ refreshKey: state });
  return (
    <>
      <h1>Supervisor console</h1>
      <p><button className="btn block-mobile" disabled={busy} onClick={() => { void allocate(); }}>Auto-allocate dirty rooms</button></p>
      {error !== null && <div className="error-box" role="alert">{error}</div>}
      {state.status === 'success' && (
        <>
          <StatusLegend />
          <FloorGrid rooms={state.rooms} />
          <h2>Workload</h2>
          <WorkloadBars rooms={state.rooms} staff={staff} />
        </>
      )}
      <h2>Rooms in maintenance</h2>
      <RoomList
        state={state}
        emptyText="No rooms under maintenance."
        select={(room) => room.status === 'maintenance'}
        renderActions={(room) => (
          <button className="btn" disabled={busy} onClick={() => { void perform({ roomId: room.id, action: 'resolve_fault' }); }}>Mark fixed</button>
        )}
      />
    </>
  );
}
