import React, { useRef, useEffect } from 'react';
import { PaperAirplaneIcon } from '@heroicons/react/24/solid';

export default function LiveChatPanel({ 
  messages, 
  newMessage, 
  setNewMessage, 
  sendMessage,
  userId 
}) {
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="p-6 border-b border-gray-600 flex-1 flex flex-col min-h-0">
      <h3 className="text-white font-bold text-xl mb-1 flex items-center gap-2">
        💬 Live Comments
      </h3>
      <p className="text-gray-400 text-xs mb-4">Real-time chat with class</p>
      
      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800 p-2">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500 text-sm">
            No comments yet. Start the conversation!
          </div>
        ) : (
          messages.map((msg, i) => {
            const isOwnMessage = msg.senderId === userId;
            
            return (
              <div 
                key={msg._id || i} 
                className={`rounded-xl p-3 border transition-all ${
                  isOwnMessage 
                    ? 'bg-blue-900/30 border-blue-500/50 ml-8' 
                    : 'bg-gray-700/50 border-gray-600/50 mr-8'
                } hover:shadow-lg`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <span className={`font-bold text-sm ${
                    isOwnMessage ? 'text-blue-300' : 'text-green-400'
                  }`}>
                    {msg.senderName || 'Anonymous'}
                    {isOwnMessage && ' (You)'}
                  </span>
                  <span className="text-gray-500 text-xs whitespace-nowrap">
                    {new Date(msg.createdAt).toLocaleTimeString([], { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </span>
                </div>
                <p className="text-white text-sm break-words">
                  {msg.message}
                </p>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>
      
      {/* Input */}
      <div className="p-4 border-t border-gray-600 bg-gray-850 mt-auto">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Write a comment..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            className="flex-1 bg-gray-700/50 text-white border border-gray-600 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-gray-400"
          />
          <button
            onClick={sendMessage}
            disabled={!newMessage.trim()}
            className={`p-2 rounded-lg transition-all ${
              newMessage.trim()
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-gray-600 text-gray-400 cursor-not-allowed'
            }`}
          >
            <PaperAirplaneIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
