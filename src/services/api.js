import axios from 'axios';

const BASE_URL ='http://localhost:5000';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Auth APIs
export const signup = (data) =>
  api.post('/api/auth/signup', data);

export const login = (data) =>
  api.post('/api/auth/login', data);

export const createRoom = (data) => api.post('/room', data);
export const getAllRooms = () => api.get('/room');
export const getRoomsByTeacher = (teacherId) => api.get(`/room/teacher/${teacherId}`);

export const getRtcToken = (data) => api.post('/token/rtc', data);


// Attendance APIs
export const logJoin = (data) =>
  api.post('/api/attendance/join', data);

export const logLeave = (data) =>
  api.post('/api/attendance/leave', data);

export const getAttendance = (roomId) =>
  api.get(`/api/attendance/${roomId}`);

// Chat APIs
export const sendMessage = (data) =>
  api.post('/api/chat/send', data);

export const getMessages = (roomId) =>
  api.get(`/api/chat/${roomId}`);

// Raise Hand APIs
export const raiseHand = (data) =>
  api.post('/api/live/raise-hand', data);

export const getRaiseHandRequests = (roomId) =>
  api.get(`/api/live/raise-hand/${roomId}`);

export const approveRaiseHand = (data) =>
  api.post('/api/live/raise-hand/approve', data);

export const rejectRaiseHand = (data) =>
  api.post('/api/live/raise-hand/reject', data);



export default api;
