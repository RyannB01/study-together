const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const socketIo = require('socket.io');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    // and any origin in development
    if (!origin || process.env.NODE_ENV === 'development') return callback(null, true);
    const allowed = (process.env.CLIENT_URL || '').split(',').map(s => s.trim());
    if (allowed.includes(origin) || allowed.includes('*')) return callback(null, true);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

// MongoDB Connection
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB Connected'))
  .catch((err) => {
    console.log('DB Error:', err.message);
    console.log('Full URI (masked):', process.env.MONGODB_URI?.replace(/:([^@]+)@/, ':****@'));
  });

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/rooms', require('./routes/roomRoutes'));
app.use('/api/lectures', require('./routes/lectureRoutes'));
app.use('/api/qa', require('./routes/qaRoutes'));
app.use('/api/flashcards', require('./routes/flashcardRoutes'));
app.use('/api/token', require('./routes/tokenRoutes'));

// Socket.io Setup
require('./utils/socketHandler')(io);

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = { app, io };
