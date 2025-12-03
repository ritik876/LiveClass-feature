import React from 'react';
import { VideoCameraIcon, ComputerDesktopIcon, UsersIcon } from '@heroicons/react/24/solid';
import {
  MicrophoneIcon as MicOffIcon,
  VideoCameraIcon as VideoOffIcon,
} from '@heroicons/react/24/outline';

export default function VideoDisplay({
  isTeacher,
  isStudent,
  isCohost,
  uidNumber,
  remoteUsers,
  hasMarkedAttendance,
  teacherStatus,
  cohosts = [], // Added cohosts list prop from LiveClass
}) {
    console.log("cohost--->",cohosts)
    // console.log("cohost-->",remoteUsers)
  return (
    <div className="flex-[7] p-4 overflow-y-auto bg-gray-900">
      <div className="h-full flex flex-col gap-4">
        {/* Teacher local video */}
        {isTeacher && (
          <div className="flex-1 relative bg-black rounded-lg overflow-hidden shadow-2xl">
            <div id="local-player" className="w-full h-full" />
            <div className="absolute bottom-4 left-4 bg-black/70 backdrop-blur-sm px-4 py-2 rounded-lg text-white text-sm font-medium">
              You (Teacher) - UID: {uidNumber}
            </div>
          </div>
        )}

        {/* Co-host local display */}
        {isCohost && !isTeacher && (
          <div className="flex-1 relative bg-black rounded-lg overflow-hidden shadow-2xl border-4 border-purple-500">
            <div id="local-player" className="w-full h-full" />
            <div className="absolute bottom-4 left-4 bg-purple-700/80 backdrop-blur-sm px-4 py-2 rounded-lg text-white text-sm font-medium flex items-center gap-1">
              <UsersIcon className="w-4 h-4" />
              You (Co-host)
            </div>
          </div>
        )}

        {/* Student waiting view */}
        {isStudent && remoteUsers.length === 0 && (
          <div className="flex-1 flex items-center justify-center bg-gray-800 rounded-lg shadow-2xl">
            <div className="text-center">
              <div className="w-24 h-24 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <VideoCameraIcon className="w-12 h-12 text-gray-500" />
              </div>
              <p className="text-gray-400 text-lg">Waiting for teacher to start the class...</p>
              {hasMarkedAttendance && (
                <p className="text-green-400 text-sm mt-2">✅ Attendance marked</p>
              )}
            </div>
          </div>
        )}

        {/* Remote users (teacher, students, and co-hosts) */}
        {remoteUsers.length > 0 && (
          <div className="grid gap-4 grid-cols-1">
            {remoteUsers.map((user) => {
              // Identify if this remote user is a cohost
              const isUserCohost = cohosts.includes(String(user.uid));

              return (
                <div
                  key={user.uid}
                  className={`relative bg-black rounded-lg overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-200 ${isUserCohost ? 'border-4 border-purple-500' : ''}`}
                  style={{ aspectRatio: '16/9' }}
                >
                  <div id={`remote-player-${user.uid}`} className="w-full h-full" />

                  {/* Show co-host badge */}
                  {isUserCohost && (
                    <div className="absolute top-3 left-3 bg-purple-600/90 px-3 py-1 rounded text-white text-xs font-semibold flex items-center gap-1">
                      <UsersIcon className="w-4 h-4" />
                      Co-host
                    </div>
                  )}

                  {/* Screen sharing indicator for students */}
                  {isStudent && teacherStatus?.isScreenSharing && (
                    <div className="absolute top-3 right-3 bg-blue-500/90 backdrop-blur-sm px-3 py-2 rounded-lg shadow-lg flex items-center gap-2">
                      <ComputerDesktopIcon className="w-5 h-5 text-white" />
                      <span className="text-white text-xs font-semibold">Screen Sharing</span>
                    </div>
                  )}

                  {/* Bottom overlay: label + status icons */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                    <div className="bg-black/70 backdrop-blur-sm px-3 py-1 rounded-lg text-white text-xs font-medium truncate">
                      {isTeacher ? `Student ${user.uid}` : isUserCohost ? 'Co-host' : 'Teacher'}
                    </div>

                    {/* Teacher/cohost status indicators (visible to students only) */}
                    {isStudent && teacherStatus && (
                      <div className="flex items-center gap-2">
                        {teacherStatus.isAudioMuted && (
                          <div
                            className="bg-red-500/90 backdrop-blur-sm p-2 rounded-lg shadow-lg"
                            title="Teacher is muted"
                          >
                            <MicOffIcon className="w-4 h-4 text-white" />
                          </div>
                        )}
                        {teacherStatus.isVideoOff && !teacherStatus.isScreenSharing && (
                          <div
                            className="bg-red-500/90 backdrop-blur-sm p-2 rounded-lg shadow-lg"
                            title="Teacher's camera is off"
                          >
                            <VideoOffIcon className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

