import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllRooms } from '../services/api';
import RoomCard from '../components/RoomCard';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const { data } = await getAllRooms();
      setRooms(data);
    } catch (err) {
      console.error('Failed to fetch rooms:', err);
    } finally {
      setLoading(false);
    }
  };

const handleJoinRoom = (room) => {
  navigate(`/live/${room._id}`, { state: { room } });
};


  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-gray-600">Loading classes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Available Live Classes</h1>
          <p className="text-gray-600">Join a class to start learning</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.length === 0 ? (
            <div className="col-span-full text-center py-20">
              <div className="text-6xl mb-4">🎓</div>
              <p className="text-gray-600 text-lg">No live classes available</p>
              <p className="text-gray-500 text-sm">Check back later for new sessions</p>
            </div>
          ) : (
            rooms.map(room => (
              <RoomCard key={room._id} room={room} onJoin={handleJoinRoom} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
