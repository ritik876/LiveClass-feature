import React from 'react';
import { UsersIcon, ChevronDownIcon } from '@heroicons/react/24/solid';

export default function AttendancePanel({ 
  groupedAttendance, 
  studentStatusMap, 
  expandedStudentIndex, 
  toggleStudentExpand 
}) {
  return (
    <div className="border-t border-gray-600 p-4 max-h-72 overflow-y-auto scrollbar-thin scrollbar-thumb-green-500 scrollbar-track-gray-800 bg-gradient-to-b from-gray-800 to-gray-900">
      <h4 className="text-green-300 font-semibold mb-3 flex items-center gap-2">
        <UsersIcon className="w-4 h-4" />
        Attendance ({groupedAttendance.length})
        <span className="text-xs text-gray-400 ml-2">
          ({Object.values(studentStatusMap).filter(Boolean).length} active)
        </span>
      </h4>
      
      {groupedAttendance.length === 0 ? (
        <div className="text-center py-4 text-gray-500 text-sm">
          No students joined yet...
        </div>
      ) : (
        <div className="space-y-2">
          {groupedAttendance.map(({ student, sessions }, index) => {
            const currentlyActive = studentStatusMap[student?._id] || false;
            
            return (
              <div key={student?._id || index} className="space-y-1">
                <div
                  onClick={() => toggleStudentExpand(index)}
                  className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-all duration-200 ${
                    currentlyActive
                      ? 'hover:bg-green-900/30'
                      : 'hover:bg-red-900/20'
                  }`}
                >
                  <div
                    className={`w-3 h-3 rounded-full transition-all duration-300 ${
                      currentlyActive
                        ? 'bg-green-400 animate-pulse shadow-lg shadow-green-500/50'
                        : 'bg-red-500 shadow-lg shadow-red-500/50'
                    }`}
                  />

                  <span
                    className={`font-medium text-sm truncate flex-1 ${
                      currentlyActive ? 'text-green-200' : 'text-red-300'
                    }`}
                  >
                    {student?.name || student?.email?.split('@')[0] || 'Anonymous'}
                  </span>

                  <span
                    className={`text-xs px-2 py-1 rounded-full font-medium ${
                      currentlyActive
                        ? 'bg-green-500/20 text-green-300 border border-green-500/50'
                        : 'bg-red-500/20 text-red-300 border border-red-500/50'
                    }`}
                  >
                    {currentlyActive ? '🟢 Active' : '🔴 Left'}
                  </span>

                  <ChevronDownIcon
                    className={`w-4 h-4 transition-transform ${
                      currentlyActive ? 'text-green-400' : 'text-red-400'
                    } ${expandedStudentIndex === index ? 'rotate-180' : ''}`}
                  />
                </div>

                {expandedStudentIndex === index && (
                  <div
                    className={`ml-8 text-xs text-gray-300 space-y-1 p-2 rounded ${
                      currentlyActive ? 'bg-green-900/20' : 'bg-red-900/20'
                    }`}
                  >
                    {sessions
                      .sort((a, b) => new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime())
                      .slice(0, 3)
                      .map((session, i) => (
                        <div key={i} className="flex justify-between items-center py-1">
                          <span className="text-gray-400">
                            Joined: {new Date(session.joinedAt).toLocaleTimeString()}
                          </span>
                          <span
                            className={`font-medium flex items-center gap-1 ${
                              session.currentlyActive ? 'text-green-400' : 'text-red-400'
                            }`}
                          >
                            {session.currentlyActive ? (
                              <>
                                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                                Active Now
                              </>
                            ) : (
                              <>
                                🔴 Left{' '}
                                {session.leftAt
                                  ? new Date(session.leftAt).toLocaleTimeString()
                                  : 'N/A'}
                              </>
                            )}
                          </span>
                        </div>
                      ))}
                    {sessions.length > 3 && (
                      <div className="text-gray-500 text-center pt-1 border-t border-gray-600/50">
                        ... and {sessions.length - 3} more session
                        {sessions.length - 3 > 1 ? 's' : ''}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
