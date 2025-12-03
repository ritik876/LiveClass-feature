import React, { useState, useEffect, useRef, useCallback } from 'react';
import AgoraRTC from 'agora-rtc-sdk-ng';
import axios from 'axios';
import { io } from 'socket.io-client';
import VideoDisplay from './VideoDisplay';
import LiveChatPanel from './LiveChatPanel';
import AttendancePanel from './AttendencePanel';
import ControlBar from './Controlbar';

// Agora client
const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });

export default function LiveClass({ channelName, uid, role, userId, userName }) {
  // STATE
  const [localTracks, setLocalTracks] = useState({ videoTrack: null, audioTrack: null });
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isClassStarted, setIsClassStarted] = useState(false);
  const [isJoined, setIsJoined] = useState(false);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [attendanceStudents, setAttendanceStudents] = useState([]);
  const [hasMarkedAttendance, setHasMarkedAttendance] = useState(false);
  const [expandedStudentIndex, setExpandedStudentIndex] = useState(null);
  const [studentStatusMap, setStudentStatusMap] = useState({});

  // ✅ CO-HOST STATE
  const [cohostRequests, setCohostRequests] = useState([]);
  const [isCohost, setIsCohost] = useState(false);
  const [cohosts, setCohosts] = useState([]);

  console.log("liveClass cohost--->",cohosts)
  const [isRejoiningCohost, setIsRejoiningCohost] = useState(false);

  // Teacher status sent over socket, used only by students
  const [teacherStatus, setTeacherStatus] = useState({
    isAudioMuted: false,
    isVideoOff: false,
    isScreenSharing: false,
  });

  const isStudent = role === 'subscriber';
  const isTeacher = role === 'publisher';

  // REFS
  const initializedRef = useRef(false);
  const screenTrackRef = useRef(null);
  const hasJoinedAttendanceRef = useRef(false);
  const isLeavingRef = useRef(false);
  const socketRef = useRef(null);
  const channelNameRef = useRef(channelName || 'default-channel');

  // UID
  const [uidNumber] = useState(() => {
    if (uid) return Number(uid);
    const key = isTeacher ? 'agoraTeacherUid' : 'agoraStudentUid';
    const existing = localStorage.getItem(key);
    if (existing) return Number(existing);
    const randomUid = Math.floor(Math.random() * 1_000_000_000);
    localStorage.setItem(key, String(randomUid));
    return randomUid;
  });

  // CHAT FUNCTIONS
  const loadChatHistory = useCallback(async () => {
    try {
      const { data } = await axios.get(`http://localhost:5000/chat/${channelNameRef.current}`);
      setMessages(data);
      console.log(`[CHAT] Loaded ${data.length} messages`);
    } catch (error) {
      console.error('[CHAT] Failed to load history:', error);
    }
  }, []);

  const sendMessage = () => {
    if (!newMessage.trim() || !socketRef.current) return;

    const messageData = {
      roomId: channelNameRef.current,
      senderId: userId,
      senderName: userName || (isTeacher ? 'Teacher' : isCohost ? 'Co-host' : 'Student'),
      message: newMessage.trim(),
    };

    socketRef.current.emit('send-message', messageData);
    setNewMessage('');
  };

  // ATTENDANCE FUNCTIONS
  const markAttendanceLeave = async () => {
    if (!isStudent || !hasJoinedAttendanceRef.current || !userId || isLeavingRef.current) return;
    isLeavingRef.current = true;

    const payload = { roomId: channelNameRef.current, studentId: userId };

    try {
      await fetch('http://localhost:5000/attendance/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      });
    } catch (error) {
      const formData = new FormData();
      formData.append('roomId', channelNameRef.current);
      formData.append('studentId', userId);
      navigator.sendBeacon('http://localhost:5000/attendance/leave', formData);
    }
  };

  const markAttendance = async () => {
    if (!isStudent || !userId) return;

    try {
      await axios.post('http://localhost:5000/attendance/join', {
        roomId: channelNameRef.current,
        studentId: userId,
      });
      hasJoinedAttendanceRef.current = true;
      setHasMarkedAttendance(true);
      console.log('[STUDENT] Attendance marked');
    } catch (error) {
      console.error('[STUDENT] Failed to mark attendance:', error);
    }
  };

  const fetchAttendance = useCallback(async () => {
    if (!isTeacher || !channelNameRef.current) return;

    try {
      const { data } = await axios.get(`http://localhost:5000/attendance/${channelNameRef.current}`);
      setAttendanceStudents(data);

      const uniqueStudentIds = [...new Set(data.map((r) => r.studentId?._id).filter(Boolean))];

      if (uniqueStudentIds.length > 0 && socketRef.current?.connected) {
        socketRef.current.emit('check-all-students-status', {
          roomId: channelNameRef.current,
          studentIds: uniqueStudentIds,
        });
      }
    } catch (error) {
      console.error('[TEACHER] Failed to fetch attendance:', error);
    }
  }, [isTeacher]);

  // ✅ CO-HOST FUNCTIONS
  const requestCohost = () => {
    if (!isStudent || isCohost || !socketRef.current) return;

    console.log('[COHOST] Requesting co-host role');
    socketRef.current.emit('request-cohost', {
      roomId: channelNameRef.current,
      studentId: userId,
      studentName: userName || 'Student',
    });
    alert('Co-host request sent to teacher!');
  };

  const acceptCohost = async (studentId, studentName) => {
    if (!isTeacher || !socketRef.current) return;

    console.log('[COHOST] Accepting:', studentName);
    socketRef.current.emit('accept-cohost', {
      roomId: channelNameRef.current,
      studentId,
      studentName,
    });
    setCohostRequests((prev) => prev.filter((req) => req.studentId !== studentId));
  };

  const rejectCohost = (studentId) => {
    if (!isTeacher || !socketRef.current) return;

    console.log('[COHOST] Rejecting:', studentId);
    socketRef.current.emit('reject-cohost', {
      roomId: channelNameRef.current,
      studentId,
    });
    setCohostRequests((prev) => prev.filter((req) => req.studentId !== studentId));
  };

  const leaveCohost = async () => {
    if (!isCohost || !socketRef.current) return;

    console.log('[COHOST] Leaving co-host role');

    try {
      // Unpublish and close tracks
      const tracks = [];
      if (localTracks.audioTrack) tracks.push(localTracks.audioTrack);
      if (localTracks.videoTrack) tracks.push(localTracks.videoTrack);
      if (screenTrackRef.current) tracks.push(screenTrackRef.current);

      if (tracks.length) {
        await client.unpublish(tracks);
        tracks.forEach((t) => t.close());
      }

      setLocalTracks({ videoTrack: null, audioTrack: null });
      screenTrackRef.current = null;
      setIsScreenSharing(false);
      setIsAudioMuted(false);
      setIsVideoMuted(false);

      // Leave and rejoin as subscriber
      await client.leave();

      const { data } = await axios.post('http://localhost:5000/token/rtc', {
        channelName: channelNameRef.current,
        uid: uidNumber,
        role: 'subscriber',
      });

      const appId = import.meta.env.VITE_AGORA_APP_ID;
      await client.join(appId, channelNameRef.current, data.token, uidNumber);

      setIsCohost(false);

      socketRef.current.emit('leave-cohost', {
        roomId: channelNameRef.current,
        studentId: userId,
      });

      console.log('[COHOST] ✅ Reverted to student role');
    } catch (err) {
      console.error('[COHOST] Error leaving:', err);
    }
  };

  // ✅ COMPLETE COHOST ACCEPTED HANDLER
  const handleCohostAccepted = async () => {
    console.log('🎉 [COHOST] Starting co-host activation...');
    console.log('   My userId:', userId);
    console.log('   My uidNumber:', uidNumber);
    console.log('   isStudent:', isStudent);
    
    if (!isStudent || isCohost) {
      console.log('⚠️  Not a student or already co-host');
      return;
    }

    setIsCohost(true);
    setIsRejoiningCohost(true);

    try {
      console.log('🔄 Step 1: Cleaning up subscriber session...');
      
      // Close existing tracks
      if (localTracks.audioTrack) {
        localTracks.audioTrack.close();
        console.log('✅ Closed audio track');
      }
      if (localTracks.videoTrack) {
        localTracks.videoTrack.close();
        console.log('✅ Closed video track');
      }
      
      // Leave channel
      await client.leave();
      console.log('✅ Left subscriber channel');

      console.log('🔄 Step 2: Requesting publisher token...');
      
      // Get NEW publisher token
      const tokenResponse = await axios.post('http://localhost:5000/token/rtc', {
        channelName: channelNameRef.current,
        uid: uidNumber,
        role: 'publisher'  // ✅ CRITICAL
      });
      
      console.log('✅ Publisher token received:', tokenResponse.data.token.substring(0, 20) + '...');

      console.log('🔄 Step 3: Re-joining as publisher...');
      
      const appId = import.meta.env.VITE_AGORA_APP_ID;
      await client.join(appId, channelNameRef.current, tokenResponse.data.token, uidNumber);
      console.log(`✅ Re-joined as publisher UID: ${uidNumber}`);

      console.log('🔄 Step 4: Creating publisher media tracks...');
      
      // Create and publish media tracks
      const [audioTrack, videoTrack] = await Promise.all([
        AgoraRTC.createMicrophoneAudioTrack(),
        AgoraRTC.createCameraVideoTrack()
      ]);

      // Muted by default (like teacher)
      await audioTrack.setEnabled(false);
      await videoTrack.setEnabled(false);

      await client.publish([audioTrack, videoTrack]);
      console.log('✅ Published audio + video tracks');

      // Update local tracks
      setLocalTracks({ audioTrack, videoTrack });
      
      // Play local preview
      setTimeout(() => {
        const playerEl = document.getElementById('local-player');
        if (playerEl && videoTrack) {
          videoTrack.play('local-player');
          console.log('✅ Local video preview started');
        }
      }, 500);

      // Update states
      setIsAudioMuted(true);
      setIsVideoMuted(true);
      setIsClassStarted(true); // ✅ Important for showing controls
      setIsRejoiningCohost(false);
      
      console.log('🎉 [COHOST] ✅ FULLY ACTIVATED AS CO-HOST!');
      alert('🎉 You are now a co-host! Use the controls to unmute camera/mic.');

    } catch (error) {
      console.error('💥 [COHOST] Activation FAILED:', error);
      console.error('Error details:', error.message);
      
      setIsCohost(false);
      setIsRejoiningCohost(false);
      alert('❌ Failed to become co-host. Error: ' + error.message);
    }
  };

  // LEAVE HANDLERS
  const handleStudentLeave = async () => {
    if (!isStudent) return;
    if (!window.confirm('Are you sure you want to leave the class?')) return;

    try {
      if (isCohost) {
        await leaveCohost();
      }

      if (hasJoinedAttendanceRef.current && userId) {
        await axios.post('http://localhost:5000/attendance/leave', {
          roomId: channelNameRef.current,
          studentId: userId,
        });
        isLeavingRef.current = true;
        hasJoinedAttendanceRef.current = false;
      }

      if (localTracks.videoTrack) localTracks.videoTrack.close();
      if (localTracks.audioTrack) localTracks.audioTrack.close();
      await client.leave();
      window.location.href = '/student/dashboard';
    } catch (err) {
      console.error('[STUDENT] Failed to leave:', err);
      alert('Failed to leave class properly.');
    }
  };

  const handleEndClass = async () => {
    if (!isTeacher) return;

    try {
      console.log('[TEACHER] Ending class...');
      const tracks = [];
      if (localTracks.audioTrack) tracks.push(localTracks.audioTrack);
      if (localTracks.videoTrack) tracks.push(localTracks.videoTrack);
      if (screenTrackRef.current) tracks.push(screenTrackRef.current);

      if (tracks.length) {
        await client.unpublish(tracks);
        tracks.forEach((t) => t.close());
      }

      await client.leave();

      setLocalTracks({ videoTrack: null, audioTrack: null });
      screenTrackRef.current = null;
      setIsClassStarted(false);
      setIsJoined(false);
      setRemoteUsers([]);
      setAttendanceStudents([]);
      setStudentStatusMap({});
      setIsScreenSharing(false);
      setIsAudioMuted(false);
      setIsVideoMuted(false);

      alert('Class ended for everyone!');
      window.location.href = '/teacher/dashboard';
    } catch (err) {
      console.error('[TEACHER] Failed to end class:', err);
    }
  };

  // SOCKET.IO
  useEffect(() => {
    if (!channelNameRef.current) return;

    console.log('[SOCKET] Connecting...');
    socketRef.current = io('http://localhost:5000', {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    const handleConnect = () => {
      console.log('[SOCKET] Connected:', socketRef.current.id);
      socketRef.current.emit('join-room', channelNameRef.current);
    };

    const handleRoomJoined = () => {
      console.log('[SOCKET] Joined room');
      loadChatHistory();
      if (isTeacher) fetchAttendance();
    };

    const handleNewMessage = (messageData) => {
      setMessages((prev) => {
        const exists = prev.some((msg) => msg._id === messageData._id);
        return exists ? prev : [...prev, messageData];
      });
    };

    const handleAttendanceUpdate = ({ type, data }) => {
      console.log('[SOCKET] Attendance update:', type);
      if (isTeacher) {
        fetchAttendance();
        if (data?.studentId?._id) {
          socketRef.current.emit('check-student-status', {
            roomId: channelNameRef.current,
            studentId: data.studentId._id,
          });
        }
      }
    };

    const handleTeacherAudioStatus = ({ isMuted }) => {
      if (isStudent) {
        setTeacherStatus((prev) => ({ ...prev, isAudioMuted: isMuted }));
      }
    };

    const handleTeacherVideoStatus = ({ isOff }) => {
      if (isStudent) {
        setTeacherStatus((prev) => ({ ...prev, isVideoOff: isOff }));
      }
    };

    const handleTeacherScreenStatus = ({ isSharing }) => {
      if (isStudent) {
        setTeacherStatus((prev) => ({ ...prev, isScreenSharing: isSharing }));
      }
    };

    // ✅ CO-HOST HANDLERS
    const handleCohostRequest = ({ studentId, studentName }) => {
      if (isTeacher) {
        console.log('[COHOST] New request from:', studentName);
        setCohostRequests((prev) => {
          if (prev.some(req => req.studentId === studentId)) return prev;
          return [...prev, { studentId, studentName }];
        });
      }
    };

    const handleCohostRejected = () => {
      if (isStudent) {
        console.log('[COHOST] ❌ Request rejected');
        alert('Teacher rejected your co-host request');
      }
    };

    const handleCohostStatusUpdate = ({ cohosts: newCohosts, action, studentName }) => {
      setCohosts(newCohosts || []);
      console.log('[COHOST] Updated list:', newCohosts);
      
      if (action === 'added' && studentName) {
        console.log(`[COHOST] ${studentName} is now a co-host`);
      }
    };

    // ✅ Register listeners
    socketRef.current.on('connect', handleConnect);
    socketRef.current.on('room-joined', handleRoomJoined);
    socketRef.current.on('new-message', handleNewMessage);
    socketRef.current.on('attendance-update', handleAttendanceUpdate);
    socketRef.current.on('student-status-response', ({ studentId, isActive }) => {
      setStudentStatusMap((prev) => ({ ...prev, [studentId]: isActive }));
    });
    socketRef.current.on('all-students-status-response', ({ statusMap }) => {
      setStudentStatusMap(statusMap);
    });
    socketRef.current.on('teacher-audio-status', handleTeacherAudioStatus);
    socketRef.current.on('teacher-video-status', handleTeacherVideoStatus);
    socketRef.current.on('teacher-screen-status', handleTeacherScreenStatus);
    socketRef.current.on('cohost-request', handleCohostRequest);
    socketRef.current.on('cohost-accepted', handleCohostAccepted); // ✅ FIXED
    socketRef.current.on('cohost-rejected', handleCohostRejected);
    socketRef.current.on('cohost-status-update', handleCohostStatusUpdate);

    return () => {
      if (socketRef.current) {
        console.log('[SOCKET] Cleanup');
        socketRef.current.off('connect', handleConnect);
        socketRef.current.off('room-joined', handleRoomJoined);
        socketRef.current.off('new-message', handleNewMessage);
        socketRef.current.off('attendance-update', handleAttendanceUpdate);
        socketRef.current.off('student-status-response');
        socketRef.current.off('all-students-status-response');
        socketRef.current.off('teacher-audio-status', handleTeacherAudioStatus);
        socketRef.current.off('teacher-video-status', handleTeacherVideoStatus);
        socketRef.current.off('teacher-screen-status', handleTeacherScreenStatus);
        socketRef.current.off('cohost-request', handleCohostRequest);
        socketRef.current.off('cohost-accepted', handleCohostAccepted);
        socketRef.current.off('cohost-rejected', handleCohostRejected);
        socketRef.current.off('cohost-status-update', handleCohostStatusUpdate);

        socketRef.current.emit('leave-room', channelNameRef.current);
        socketRef.current.disconnect();
      }
    };
  }, [isTeacher, fetchAttendance, loadChatHistory, isStudent]);

  // AGORA INITIALIZATION
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    let subscribedUsers = [];

    async function initAgora() {
      try {
        console.log('[AGORA] Initializing...');
        const { data } = await axios.post('http://localhost:5000/token/rtc', {
          channelName: channelNameRef.current,
          uid: uidNumber,
          role: isTeacher ? 'publisher' : 'subscriber', // Start as subscriber
        });

        const appId = import.meta.env.VITE_AGORA_APP_ID;

        await client.join(appId, channelNameRef.current, data.token, uidNumber);
        console.log(`[${isTeacher ? 'TEACHER' : 'STUDENT'}] Joined channel`);
        setIsJoined(true);

        if (isStudent) {
          setTimeout(markAttendance, 500);
        }

        // Subscribe to existing remote users
        const existing = client.remoteUsers || [];
        for (const user of existing) {
          if (!subscribedUsers.some((u) => u.uid === user.uid)) {
            await client.subscribe(user, 'video');
            await client.subscribe(user, 'audio');
            subscribedUsers.push(user);
            setRemoteUsers([...subscribedUsers]);

            const containerId = `remote-player-${user.uid}`;
            setTimeout(() => {
              const el = document.getElementById(containerId);
              if (el && user.videoTrack) {
                user.videoTrack.play(containerId);
                if (!isTeacher) setIsClassStarted(true);
              }
            }, 100);

            if (user.audioTrack) {
              user.audioTrack.play();
            }
          }
        }

        client.on('user-published', async (user, mediaType) => {
          console.log('[AGORA] User published:', user.uid, mediaType);
          
          await client.subscribe(user, mediaType);
          
          if (mediaType === 'video') {
            if (!subscribedUsers.some((u) => u.uid === user.uid)) {
              subscribedUsers.push(user);
              setRemoteUsers([...subscribedUsers]);
            }

            const containerId = `remote-player-${user.uid}`;
            setTimeout(() => {
              const el = document.getElementById(containerId);
              if (el && user.videoTrack) {
                user.videoTrack.play(containerId);
                if (!isTeacher) setIsClassStarted(true);
              }
            }, 100);
          }
          
          if (mediaType === 'audio' && user.audioTrack) {
            user.audioTrack.play();
          }
        });

        client.on('user-unpublished', (user, mediaType) => {
          console.log('[AGORA] User unpublished:', user.uid, mediaType);
          if (mediaType === 'video') {
            subscribedUsers = subscribedUsers.filter((u) => u.uid !== user.uid);
            setRemoteUsers([...subscribedUsers]);
            if (!isTeacher && subscribedUsers.length === 0) {
              setIsClassStarted(false);
            }
          }
        });

        client.on('user-left', (user) => {
          console.log('[AGORA] User left:', user.uid);
          subscribedUsers = subscribedUsers.filter((u) => u.uid !== user.uid);
          setRemoteUsers([...subscribedUsers]);
        });
      } catch (error) {
        console.error('[AGORA] Init error:', error);
        alert('Failed to join live class.');
      }
    }

    initAgora();

    return () => {
      console.log('[AGORA] Cleanup');
      if (isStudent && hasJoinedAttendanceRef.current && userId && !isLeavingRef.current) {
        markAttendanceLeave();
      }

      if (localTracks.videoTrack) localTracks.videoTrack.close();
      if (localTracks.audioTrack) localTracks.audioTrack.close();
      if (screenTrackRef.current) screenTrackRef.current.close();
      client.leave();
    };
  }, [isTeacher, userId]);

  // BROWSER EVENTS FOR STUDENT
  useEffect(() => {
    if (!isStudent || !userId) return;

    const handleBeforeUnload = () => {
      console.log('[STUDENT] beforeunload');
      markAttendanceLeave();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isStudent, userId]);

  useEffect(() => {
    if (!isStudent || !userId) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && hasJoinedAttendanceRef.current) {
        console.log('[STUDENT] hidden');
        markAttendanceLeave();
      }
    };

    const handlePopState = () => {
      console.log('[STUDENT] back button');
      markAttendanceLeave();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('popstate', handlePopState);
    window.history.pushState({ liveClass: true }, '');

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isStudent, userId]);

  // PERIODIC STATUS REFRESH (teacher only)
  useEffect(() => {
    if (!isTeacher || !socketRef.current) return;

    const interval = setInterval(() => {
      const uniqueStudentIds = [
        ...new Set(attendanceStudents.map((record) => record.studentId?._id).filter(Boolean)),
      ];

      if (uniqueStudentIds.length > 0 && socketRef.current?.connected) {
        socketRef.current.emit('check-all-students-status', {
          roomId: channelNameRef.current,
          studentIds: uniqueStudentIds,
        });
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [isTeacher, attendanceStudents]);

  // CONTROL FUNCTIONS
  const handleStartClass = async () => {
    if (isClassStarted || !isTeacher || !isJoined) return;
    
    try {
      console.log('[TEACHER] Starting class...');
      const [microphoneTrack, cameraTrack] = await Promise.all([
        AgoraRTC.createMicrophoneAudioTrack(),
        AgoraRTC.createCameraVideoTrack(),
      ]);

      await client.publish([microphoneTrack, cameraTrack]);
      
      setLocalTracks({ videoTrack: cameraTrack, audioTrack: microphoneTrack });
      cameraTrack.play('local-player');
      setIsClassStarted(true);

      await microphoneTrack.setEnabled(false);
      await cameraTrack.setEnabled(false);
      setIsAudioMuted(true);
      setIsVideoMuted(true);

      if (socketRef.current) {
        socketRef.current.emit('teacher-audio-status', {
          roomId: channelNameRef.current,
          isMuted: true,
        });
        socketRef.current.emit('teacher-video-status', {
          roomId: channelNameRef.current,
          isOff: true,
        });
      }

      console.log('[TEACHER] Class started (muted by default)');
    } catch (err) {
      console.error('[TEACHER] Failed to start class:', err);
      alert(`Failed to start class: ${err.message || 'Check camera/mic permissions'}`);
    }
  };

  const toggleAudio = async () => {
    const track = localTracks.audioTrack;
    if (!track) return;

    const newMutedState = !isAudioMuted;
    await track.setEnabled(!newMutedState);
    setIsAudioMuted(newMutedState);

    if ((isTeacher || isCohost) && socketRef.current) {
      socketRef.current.emit('teacher-audio-status', {
        roomId: channelNameRef.current,
        isMuted: newMutedState,
      });
      console.log(`[${isTeacher ? 'TEACHER' : 'COHOST'}] Audio`, newMutedState ? 'muted' : 'unmuted');
    }
  };

  const toggleVideo = async () => {
    const track = localTracks.videoTrack;
    if (!track) return;

    const newMutedState = !isVideoMuted;
    await track.setEnabled(!newMutedState);
    setIsVideoMuted(newMutedState);

    if ((isTeacher || isCohost) && socketRef.current) {
      socketRef.current.emit('teacher-video-status', {
        roomId: channelNameRef.current,
        isOff: newMutedState,
      });
      console.log(`[${isTeacher ? 'TEACHER' : 'COHOST'}] Video`, newMutedState ? 'off' : 'on');
    }
  };

  const toggleScreenShare = async () => {
    if (!isTeacher && !isCohost) return;

    const currentVideoTrack = localTracks.videoTrack;
    const playerId = 'local-player';

    try {
      if (isScreenSharing) {
        console.log(`[${isTeacher ? 'TEACHER' : 'COHOST'}] Stopping screen share...`);
        if (screenTrackRef.current) {
          await client.unpublish([screenTrackRef.current]);
          screenTrackRef.current.close();
          screenTrackRef.current = null;
        }

        if (currentVideoTrack) {
          await client.publish([currentVideoTrack]);
          currentVideoTrack.play(playerId);
          await currentVideoTrack.setEnabled(!isVideoMuted);
        }

        setIsScreenSharing(false);

        if (socketRef.current) {
          socketRef.current.emit('teacher-screen-status', {
            roomId: channelNameRef.current,
            isSharing: false,
          });
        }
      } else {
        console.log(`[${isTeacher ? 'TEACHER' : 'COHOST'}] Starting screen share...`);
        const screenTrack = await AgoraRTC.createScreenVideoTrack({
          encoderConfig: '1080p_1',
          optimizationMode: 'detail',
        });

        if (currentVideoTrack) {
          await client.unpublish([currentVideoTrack]);
        }

        await client.publish([screenTrack]);
        screenTrackRef.current = screenTrack;
        screenTrack.play(playerId);

        setIsScreenSharing(true);

        if (socketRef.current) {
          socketRef.current.emit('teacher-screen-status', {
            roomId: channelNameRef.current,
            isSharing: true,
          });
        }

        screenTrack.on('track-ended', async () => {
          console.log(`[${isTeacher ? 'TEACHER' : 'COHOST'}] Screen share stopped by user`);
          if (screenTrackRef.current) {
            await client.unpublish([screenTrackRef.current]);
            screenTrackRef.current.close();
            screenTrackRef.current = null;
          }
          if (currentVideoTrack) {
            await client.publish([currentVideoTrack]);
            currentVideoTrack.play(playerId);
            await currentVideoTrack.setEnabled(!isVideoMuted);
          }
          setIsScreenSharing(false);
          if (socketRef.current) {
            socketRef.current.emit('teacher-screen-status', {
              roomId: channelNameRef.current,
              isSharing: false,
            });
          }
        });
      }
    } catch (err) {
      console.error(`[${isTeacher ? 'TEACHER' : 'COHOST'}] Screen share error:`, err);
      setIsScreenSharing(false);
    }
  };

  const toggleHandRaise = () => setHandRaised((prev) => !prev);

  const toggleStudentExpand = (index) => {
    setExpandedStudentIndex((prev) => (prev === index ? null : index));
  };

  // GROUP ATTENDANCE
  const grouped = attendanceStudents.reduce((acc, record) => {
    const studentId = record.studentId?._id || 'unknown';
    if (!acc[studentId]) {
      acc[studentId] = { student: record.studentId, sessions: [], mostRecentJoin: null };
    }
    acc[studentId].sessions.push(record);
    return acc;
  }, {});

  Object.values(grouped).forEach((studentData) => {
    const joinTimes = studentData.sessions.map((s) => new Date(s.joinedAt).getTime());
    studentData.mostRecentJoin = Math.max(...joinTimes);
  });

  const groupedAttendance = Object.values(grouped).sort((a, b) => {
    const aActive = studentStatusMap[a.student?._id] || false;
    const bActive = studentStatusMap[b.student?._id] || false;
    if (aActive && !bActive) return -1;
    if (!aActive && bActive) return 1;
    return b.mostRecentJoin - a.mostRecentJoin;
  });

  return (
    <div className="fixed inset-0 bg-gray-900 flex flex-col">
      {/* Header */}
      <div className="bg-gray-800 px-6 py-3 flex items-center justify-between">
        <div>
          <h2 className="text-white font-semibold text-lg">
            {isTeacher ? '🎥 Teaching' : isCohost ? '🎙️ Co-hosting' : '📚 Attending'}: Live Class
          </h2>
          <p className="text-gray-400 text-xs">
            Channel: <span className="font-mono">{channelNameRef.current}</span> | UID: {uidNumber}
            {isRejoiningCohost && <span className="ml-2 text-yellow-400">⏳ Activating co-host...</span>}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {!isJoined ? (
            <span className="text-yellow-400 text-xs bg-yellow-900/30 px-3 py-1 rounded-full flex items-center gap-2">
              <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
              Connecting...
            </span>
          ) : isClassStarted ? (
            <span className="flex items-center gap-2 text-xs font-medium text-red-400 bg-red-900/30 px-3 py-1 rounded-full">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              LIVE
            </span>
          ) : (
            <span className="text-green-400 text-xs bg-green-900/30 px-3 py-1 rounded-full">
              Connected
            </span>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        <VideoDisplay
          isTeacher={isTeacher}
          isStudent={isStudent}
          isCohost={isCohost}
          uidNumber={uidNumber}
          remoteUsers={remoteUsers}
          hasMarkedAttendance={hasMarkedAttendance}
          teacherStatus={teacherStatus}
          cohosts={cohosts}
        />

        {/* Right Panel */}
        <div className="flex-[3] bg-gray-800 border-l border-gray-700 flex flex-col">
          <LiveChatPanel
            messages={messages}
            newMessage={newMessage}
            setNewMessage={setNewMessage}
            sendMessage={sendMessage}
            userId={userId}
          />

          {/* ✅ CO-HOST REQUESTS PANEL */}
          {isTeacher && cohostRequests.length > 0 && (
            <div className="border-t border-gray-600 p-4 bg-gradient-to-b from-purple-900/50 to-transparent">
              <h4 className="text-purple-300 font-semibold mb-3 flex items-center gap-2">
                🎙️ Co-host Requests ({cohostRequests.length})
              </h4>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {cohostRequests.map(({ studentId, studentName }) => (
                  <div key={studentId} className="flex items-center justify-between p-2 bg-gray-800/50 rounded-lg">
                    <span className="text-white text-sm font-medium truncate">
                      {studentName}
                    </span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => acceptCohost(studentId, studentName)}
                        className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white text-xs rounded font-medium transition"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => rejectCohost(studentId)}
                        className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white text-xs rounded font-medium transition"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isTeacher && (
            <AttendancePanel
              groupedAttendance={groupedAttendance}
              studentStatusMap={studentStatusMap}
              expandedStudentIndex={expandedStudentIndex}
              toggleStudentExpand={toggleStudentExpand}
            />
          )}
        </div>
      </div>

      {/* ✅ CO-HOST LOCAL VIDEO (if co-host) */}
      {isCohost && localTracks.videoTrack && (
        <div className="absolute bottom-24 right-8 w-64 h-48 bg-black rounded-lg overflow-hidden shadow-2xl border-4 border-purple-500 z-50">
          <div id="local-player" className="w-full h-full" />
          <div className="absolute bottom-2 left-2 bg-purple-600/90 px-3 py-1 rounded text-white text-xs font-bold flex items-center gap-1">
            🎙️ You (Co-host)
          </div>
          {isVideoMuted && (
            <div className="absolute inset-0 bg-gray-900 flex items-center justify-center">
              <p className="text-gray-400 text-sm">Camera Off</p>
            </div>
          )}
        </div>
      )}

      {/* Bottom controls */}
      <ControlBar
        isTeacher={isTeacher}
        isStudent={isStudent}
        isCohost={isCohost}
        isClassStarted={isClassStarted}
        isJoined={isJoined}
        isAudioMuted={isAudioMuted}
        isVideoMuted={isVideoMuted}
        isScreenSharing={isScreenSharing}
        handRaised={handRaised}
        requestCohost={requestCohost}
        leaveCohost={leaveCohost}
        cohostRequests={cohostRequests}
        handleStartClass={handleStartClass}
        toggleAudio={toggleAudio}
        toggleVideo={toggleVideo}
        toggleScreenShare={toggleScreenShare}
        handleEndClass={handleEndClass}
        handleStudentLeave={handleStudentLeave}
        toggleHandRaise={toggleHandRaise}
      />
    </div>
  );
}
