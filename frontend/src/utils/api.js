import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global error handler
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

export const roomAPI = {
  createRoom: (data) => api.post('/rooms', data),
  getRooms: () => api.get('/rooms'),
  getRoomById: (id) => api.get(`/rooms/${id}`),
  joinRoom: (id) => api.post(`/rooms/${id}/join`),
  leaveRoom: (id) => api.post(`/rooms/${id}/leave`),
  updatePhase: (id, phase) => api.put(`/rooms/${id}/phase`, { phase }),
  updateMuteStatus: (id, userId, isMuted) => api.put(`/rooms/${id}/mute`, { userId, isMuted }),
  updateLectureInfo: (id, data) => api.put(`/rooms/${id}/lecture-info`, data),
};

export const lectureAPI = {
  saveLecture: (data) => api.post('/lectures', data),
  getLecturesByRoom: (roomId) => api.get(`/lectures/room/${roomId}`),
  getLectureById: (id) => api.get(`/lectures/${id}`),
};

export const qaAPI = {
  askQuestion: (data) => api.post('/qa', data),
  getQuestions: (roomId) => api.get(`/qa/${roomId}`),
  answerQuestion: (id, answer) => api.put(`/qa/${id}/answer`, { answer }),
  upvoteQuestion: (id) => api.put(`/qa/${id}/upvote`),
};

export const flashcardAPI = {
  generateFlashcards: (data) => api.post('/flashcards/generate', data),
  getFlashcards: (params) => api.get('/flashcards', { params }),
  updateProgress: (data) => api.post('/flashcards/progress', data),
  getUserProgress: () => api.get('/flashcards/progress/user'),
};

export const tokenAPI = {
  generateToken: (data) => api.post('/token/generate', data),
};

export default api;
