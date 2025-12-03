import React, { useState } from 'react';

export default function ChatBox({ messages, onSendMessage }) {
  const [inputText, setInputText] = useState('');

  const handleSend = () => {
    const trimmed = inputText.trim();
    if (trimmed === '') return;
    onSendMessage(trimmed);
    setInputText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div style={{ 
      border: '1px solid #ccc', 
      padding: '10px',
      width: '100%', 
      maxWidth: '400px',
      display: 'flex',
      flexDirection: 'column',
      height: '300px' 
    }}>
      <div 
        style={{ 
          flexGrow: 1, 
          overflowY: 'auto', 
          marginBottom: '10px' 
        }}
      >
        {messages.map((msg, index) => (
          <div key={index} style={{ marginBottom: '5px' }}>
            <strong>{msg.senderId}:</strong> {msg.text}
          </div>
        ))}
      </div>

      <textarea
        value={inputText}
        onChange={(e) => setInputText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type your message..."
        rows={3}
        style={{ resize: 'none', padding: '5px' }}
      />
      <button onClick={handleSend} style={{ marginTop: '5px', padding: '6px 12px' }}>
        Send
      </button>
    </div>
  );
}
