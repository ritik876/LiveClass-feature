import React, { useEffect, useRef } from 'react';

export default function VideoPlayer({ videoTrack, uid }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoTrack) {
      videoTrack.play(videoRef.current);
    }
    return () => {
      if (videoTrack) {
        videoTrack.stop();
      }
    };
  }, [videoTrack]);

  return (
    <div
      ref={videoRef}
      id={`player-${uid}`}
      style={{
        width: '200px',
        height: '150px',
        backgroundColor: '#000',
        borderRadius: '8px',
        overflow: 'hidden',
        margin: '10px'
      }}
    />
  );
}
