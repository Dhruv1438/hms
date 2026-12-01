import { RoomList } from '../components/RoomList';
import { useRoomActions } from '../hooks/useRoomActions';
import { useRooms } from '../hooks/useRooms';

export default function ReceptionPage() {
  const { state, reload } = useRooms();
  const { busy, error, perform } = useRoomActions({ onDone: reload });
  return (
    <>
      <h1>Reception desk</h1>
      {error !== null && <div className="error-box" role="alert">{error}</div>}
      <h2>Ready to sell</h2>
      <RoomList
        state={state}
        emptyText="No clean rooms right now."
        select={(room) => room.status === 'clean'}
        renderActions={(room) => <button className="btn" disabled={busy} onClick={() => { void perform({ roomId: room.id, action: 'checkin' }); }}>Check in</button>}
      />
      <h2>Occupied</h2>
      <RoomList
        state={state}
        emptyText="No occupied rooms."
        select={(room) => room.status === 'occupied'}
        renderActions={(room) => <button className="btn secondary" disabled={busy} onClick={() => { void perform({ roomId: room.id, action: 'checkout' }); }}>Check out</button>}
      />
    </>
  );
}
