import React from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import LiveClass from '../components/LiveClass';

function stringToNumberUID(str) {
  if (!str) return 0;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export default function LiveClassPage() {
  const { roomId } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  console.log("user-->",user?.name)
  const room = location.state?.room;

  const role = user?.role === 'teacher' ? 'publisher' : 'subscriber';

  const numericUid = stringToNumberUID(user?.id);

  return (
    <div style={{ padding: '20px', backgroundColor: '#f5f5f5', minHeight: 'calc(100vh - 60px)' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <h2 style={{ marginBottom: '20px', color: '#338DFB' }}>
          {room?.title || 'Live Class Session'}
        </h2>
        <LiveClass userName={user?.name} channelName={roomId} uid={numericUid} role={role} userId={user?.id} />
      </div>
    </div>
  );
}
