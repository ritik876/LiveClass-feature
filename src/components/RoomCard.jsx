export default function RoomCard({ room, onJoin }) {
  return (
    <div className="card hover:-translate-y-1 cursor-pointer border border-gray-100">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xl font-bold text-gray-800">{room.title}</h3>
        {room.isLive && (
          <span className="flex items-center gap-1 bg-red-100 text-red-600 px-3 py-1 rounded-full text-xs font-semibold">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
            LIVE
          </span>
        )}
      </div>

      <p className="text-sm text-gray-600 mb-2">
        Teacher: {room.teacherId?.name || 'Unknown'}
      </p>

      <p className="text-sm text-gray-600 mb-4">
        Schedule:{' '}
        {room.scheduleTime
          ? new Date(room.scheduleTime).toLocaleString()
          : 'Not scheduled'}
      </p>

      <button
        onClick={() => onJoin(room)}
        className="btn-primary w-full"
      >
        Join Class
      </button>
    </div>
  );
}
