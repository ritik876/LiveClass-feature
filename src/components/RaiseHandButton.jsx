import React, { useState } from 'react';

export default function RaiseHandButton({ onRaiseHand }) {
  const [raised, setRaised] = useState(false);

  const handleRaiseHand = () => {
    if (raised) return; // prevent multiple raises
    onRaiseHand();
    setRaised(true);
  };

  return (
    <button
      onClick={handleRaiseHand}
      disabled={raised}
      style={{
        padding: '10px 20px',
        backgroundColor: raised ? '#ccc' : '#007bff',
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        cursor: raised ? 'not-allowed' : 'pointer',
        fontWeight: 'bold',
        marginTop: '10px'
      }}
    >
      {raised ? 'Hand Raised' : 'Raise Hand'}
    </button>
  );
}
