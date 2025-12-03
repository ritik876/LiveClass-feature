import React from 'react';
import {
  MicrophoneIcon,
  VideoCameraIcon,
  PhoneXMarkIcon,
  ComputerDesktopIcon,
  HandRaisedIcon,
  UsersIcon,
  ArrowLeftOnRectangleIcon,
} from '@heroicons/react/24/solid';
import {
  MicrophoneIcon as MicOffIcon,
  VideoCameraIcon as VideoOffIcon,
} from '@heroicons/react/24/outline';

export default function ControlBar({
  isTeacher,
  isStudent,
  isCohost,
  isClassStarted,
  isJoined,
  isAudioMuted,
  isVideoMuted,
  isScreenSharing,
  handRaised,
  requestCohost,
  leaveCohost,
  cohostRequests,
  handleStartClass,
  toggleAudio,
  toggleVideo,
  toggleScreenShare,
  handleEndClass,
  handleStudentLeave,
  toggleHandRaise,
}) {
  return (
    <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-6 py-4 flex items-center justify-center gap-4 border-t border-gray-700">
      {!isClassStarted && isTeacher && (
        <button
          onClick={handleStartClass}
          disabled={!isJoined}
          className={`px-8 py-4 rounded-2xl font-bold text-lg shadow-2xl hover:shadow-3xl transform hover:-translate-y-1 transition-all duration-200 flex items-center gap-3 ${
            isJoined
              ? 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white'
              : 'bg-gray-600 text-gray-400 cursor-not-allowed'
          }`}
        >
          <VideoCameraIcon className="w-6 h-6" />
          {isJoined ? 'Start Class' : 'Connecting...'}
        </button>
      )}

      {isClassStarted && (isTeacher || isCohost) && (
        <>
          <button
            onClick={toggleAudio}
            className={`p-4 rounded-2xl text-white shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-200 ${
              isAudioMuted
                ? 'bg-gradient-to-r from-red-500 to-red-600 shadow-red-500/50 ring-2 ring-red-400'
                : 'bg-gray-700 hover:bg-gray-600 shadow-gray-500/25'
            }`}
            title={isAudioMuted ? 'Unmute Microphone' : 'Mute Microphone'}
          >
            {isAudioMuted ? (
              <MicOffIcon className="w-7 h-7" />
            ) : (
              <MicrophoneIcon className="w-7 h-7" />
            )}
          </button>

          <button
            onClick={toggleVideo}
            className={`p-4 rounded-2xl text-white shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-200 ${
              isVideoMuted
                ? 'bg-gradient-to-r from-red-500 to-red-600 shadow-red-500/50 ring-2 ring-red-400'
                : 'bg-gray-700 hover:bg-gray-600 shadow-gray-500/25'
            }`}
            title={isVideoMuted ? 'Turn On Camera' : 'Turn Off Camera'}
          >
            {isVideoMuted ? (
              <VideoOffIcon className="w-7 h-7" />
            ) : (
              <VideoCameraIcon className="w-7 h-7" />
            )}
          </button>

          <button
            onClick={toggleScreenShare}
            className={`p-4 rounded-2xl text-white shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-200 ${
              isScreenSharing
                ? 'bg-gradient-to-r from-blue-500 to-blue-600 shadow-blue-500/50 ring-2 ring-blue-400'
                : 'bg-gray-700 hover:bg-gray-600 shadow-gray-500/25'
            }`}
            title={isScreenSharing ? 'Stop Sharing Screen' : 'Share Screen'}
          >
            <ComputerDesktopIcon className="w-7 h-7" />
          </button>
        </>
      )}

      <div className="w-px h-12 bg-gray-600" />

      {isTeacher && (
        <button
          onClick={handleEndClass}
          className="p-4 rounded-2xl bg-gradient-to-r from-red-500 to-red-600 text-white shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-200"
          title="End Class for Everyone"
        >
          <PhoneXMarkIcon className="w-7 h-7" />
        </button>
      )}

      {isStudent && !isCohost && (
        <button
          onClick={requestCohost}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-200 flex items-center gap-2 font-semibold text-sm"
          title="Request to be Co-host"
        >
          <UsersIcon className="w-5 h-5" />
          Request Co-host
        </button>
      )}

      {isCohost && (
        <button
          onClick={leaveCohost}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-200 flex items-center gap-2 font-semibold text-sm"
          title="Leave Co-host role"
        >
          <ArrowLeftOnRectangleIcon className="w-5 h-5" />
          Leave Co-host
        </button>
      )}

      {isStudent && (
        <>
          <div className="w-px h-12 bg-gray-600" />

          <button
            onClick={handleStudentLeave}
            className="px-6 py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-200 flex items-center gap-2 font-semibold"
            title="Leave Class"
          >
            <ArrowLeftOnRectangleIcon className="w-6 h-6" />
            Leave Class
          </button>

          <div className="w-px h-12 bg-gray-600" />

          <button
            onClick={toggleHandRaise}
            className={`p-4 rounded-2xl text-white shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-200 ${
              handRaised
                ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 shadow-yellow-500/50 ring-2 ring-yellow-400'
                : 'bg-gray-700 hover:bg-gray-600 shadow-gray-500/25'
            }`}
            title={handRaised ? 'Lower Hand' : 'Raise Hand'}
          >
            <HandRaisedIcon className="w-7 h-7" />
          </button>
        </>
      )}
    </div>
  );
}
