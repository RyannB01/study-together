const Room = require('../models/Room');

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('Socket connected:', socket.id);

    // ── Join a study room ──────────────────────────────────────────────────────
    socket.on('joinRoom', async ({ roomId, userId, userName }) => {
      socket.join(roomId);
      socket.data.roomId = roomId;
      socket.data.userId = userId;
      socket.data.userName = userName;

      try {
        const room = await Room.findById(roomId);
        const participants = room ? room.participants : [];

        // Tell everyone in the room someone joined
        io.to(roomId).emit('userJoined', {
          userId,
          userName,
          participants,
          message: `${userName} joined the room`,
        });

        // Also send updated participants list to everyone
        io.to(roomId).emit('participantsUpdated', { participants });
      } catch (err) {
        console.error('joinRoom socket error:', err.message);
      }
    });

    // ── Leave a study room ─────────────────────────────────────────────────────
    socket.on('leaveRoom', async ({ roomId, userId, userName }) => {
      socket.leave(roomId);
      io.to(roomId).emit('userLeft', {
        userId,
        message: `${userName} left the room`,
      });

      // Refresh participants for remaining users
      try {
        const room = await Room.findById(roomId);
        if (room) {
          io.to(roomId).emit('participantsUpdated', { participants: room.participants });
        }
      } catch {}
    });

    // ── Mute / unmute ──────────────────────────────────────────────────────────
    socket.on('toggleMute', ({ roomId, userId, isMuted }) => {
      io.to(roomId).emit('muteStatusChanged', { userId, isMuted });
    });

    // ── Mute all (teacher only) ────────────────────────────────────────────────
    socket.on('muteAll', ({ roomId, exceptUserId }) => {
      io.to(roomId).emit('muteAll', { exceptUserId });
    });

    // ── Phase change ───────────────────────────────────────────────────────────
    socket.on('phaseChange', ({ roomId, phase, subtopics, lectureId }) => {
      io.to(roomId).emit('phaseChanged', { phase, subtopics, lectureId });
    });

    // ── Live transcript sync ───────────────────────────────────────────────────
    socket.on('transcriptUpdate', ({ roomId, transcript }) => {
      // Broadcast to everyone EXCEPT the sender (teacher)
      socket.to(roomId).emit('transcriptUpdated', { transcript });
    });

    // ── Q&A ────────────────────────────────────────────────────────────────────
    socket.on('questionAsked', ({ roomId, question }) => {
      io.to(roomId).emit('newQuestion', question);
    });

    socket.on('questionAnswered', ({ roomId, question }) => {
      io.to(roomId).emit('questionUpdated', question);
    });

    socket.on('questionUpvoted', ({ roomId, question }) => {
      io.to(roomId).emit('questionUpdated', question);
    });

    // ── Flashcards ready ───────────────────────────────────────────────────────
    socket.on('flashcardsReady', ({ roomId, lectureId }) => {
      io.to(roomId).emit('flashcardsReady', { lectureId });
    });

    // ── Disconnect ─────────────────────────────────────────────────────────────
    socket.on('disconnect', async () => {
      const { roomId, userId, userName } = socket.data;
      if (roomId && userId) {
        io.to(roomId).emit('userLeft', {
          userId,
          message: `${userName || 'A user'} disconnected`,
        });
        // Refresh participants list for remaining users
        try {
          const room = await Room.findById(roomId);
          if (room) {
            io.to(roomId).emit('participantsUpdated', { participants: room.participants });
          }
        } catch {}
      }
      console.log('Socket disconnected:', socket.id);
    });
  });
};
