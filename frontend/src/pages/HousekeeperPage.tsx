import { RoomList } from '../components/RoomList';
import { useRoomActions } from '../hooks/useRoomActions';
import { useRooms } from '../hooks/useRooms';

export default function HousekeeperPage() {
  const { state, reload } = useRooms();
  const { busy, error, perform } = useRoomActions({ onDone: reload });
  return (
    <>
      <h1>My rooms</h1>
      {error !== null && <div className="error-box" role="alert">{error}</div>}
      <RoomList
        state={state}
        emptyText="No rooms assigned right now."
        select={() => true}
        renderActions={(room) => (
          <>
            {room.status === 'dirty' && <button className="btn" disabled={busy} onClick={() => { void perform({ roomId: room.id, action: 'start' }); }}>Start</button>}
            {room.status === 'in_progress' && <button className="btn" disabled={busy} onClick={() => { void perform({ roomId: room.id, action: 'finish' }); }}>Finish</button>}
            <button className="btn danger" disabled={busy} onClick={() => { void perform({ roomId: room.id, action: 'report_fault' }); }}>Report fault</button>
          </>
        )}
      />
    </>
  );
}
