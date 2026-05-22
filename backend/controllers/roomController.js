const Room = require('../models/Room');
const User = require('../models/User');
const { v4: uuidv4 } = require('uuid');

exports.createRoom = async (req, res) => {
  try {
    const { name, description, topic } = req.body;
    if (!name || !topic) return res.status(400).json({ error: 'Name and topic are required' });

    const user = await User.findById(req.user.id).select('name avatar');
    const roomId = uuidv4();

    const room = new Room({
      roomId,
      name,
      description,
      topic,
      createdBy: req.user.id,
      participants: [
        {
          userId: req.user.id,
          name: user.name,
          avatar: user.avatar,
          joinedAt: new Date(),
          isMuted: false,
          isTeacher: true,
        },
      ],
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    });

    await room.save();
    await room.populate('createdBy', 'name avatar');
    await User.findByIdAndUpdate(req.user.id, { $inc: { 'statistics.roomsJoined': 1 } });

    res.status(201).json(room);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAllRooms = async (req, res) => {
  try {
    const rooms = await Room.find({ status: 'active' })
      .populate('createdBy', 'name avatar')
      .sort({ createdAt: -1 });
    res.json(rooms);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getRoomById = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id).populate('createdBy', 'name avatar');
    if (!room) return res.status(404).json({ error: 'Room not found' });
    res.json(room);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getRoomByRoomId = async (req, res) => {
  try {
    const room = await Room.findOne({ roomId: req.params.roomId }).populate('createdBy', 'name avatar');
    if (!room) return res.status(404).json({ error: 'Room not found' });
    res.json(room);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.joinRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ error: 'Room not found' });

    // Re-activate room if it was marked completed but creator is rejoining
    if (room.status === 'completed') {
      const isCreator = room.createdBy.toString() === req.user.id;
      if (isCreator) {
        room.status = 'active';
      } else {
        return res.status(400).json({ error: 'Room is no longer active' });
      }
    }

    const user = await User.findById(req.user.id).select('name avatar');
    const existingIndex = room.participants.findIndex(
      (p) => p.userId.toString() === req.user.id
    );

    const isCreator = room.createdBy.toString() === req.user.id;

    if (existingIndex === -1) {
      // New participant
      room.participants.push({
        userId: req.user.id,
        name: user.name,
        avatar: user.avatar,
        joinedAt: new Date(),
        isMuted: !isCreator,
        isTeacher: isCreator,
      });
      await User.findByIdAndUpdate(req.user.id, { $inc: { 'statistics.roomsJoined': 1 } });
    } else {
      // Rejoin after refresh — just update name/avatar in case they changed
      room.participants[existingIndex].name = user.name;
      room.participants[existingIndex].avatar = user.avatar;
    }

    await room.save();
    res.json(room);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.leaveRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ error: 'Room not found' });

    const isCreator = room.createdBy.toString() === req.user.id;

    // Remove the participant
    room.participants = room.participants.filter(
      (p) => p.userId.toString() !== req.user.id
    );

    // Only mark completed if the teacher explicitly leaves
    if (isCreator) {
      room.status = 'completed';
    }

    await room.save();
    res.json({ message: 'Left room successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updatePhase = async (req, res) => {
  try {
    const { phase } = req.body;
    const validPhases = ['teaching', 'qa', 'flashcards'];
    if (!validPhases.includes(phase)) return res.status(400).json({ error: 'Invalid phase' });

    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ error: 'Room not found' });

    if (room.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the teacher can change the phase' });
    }

    room.currentPhase = phase;
    await room.save();
    res.json(room);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateMuteStatus = async (req, res) => {
  try {
    const { userId, isMuted } = req.body;
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ error: 'Room not found' });

    const participant = room.participants.find((p) => p.userId.toString() === userId);
    if (participant) {
      participant.isMuted = isMuted;
      await room.save();
    }

    res.json(room);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateLectureInfo = async (req, res) => {
  try {
    const { lectureTranscript, subtopics, currentLectureId } = req.body;
    const room = await Room.findByIdAndUpdate(
      req.params.id,
      { lectureTranscript, subtopics, currentLectureId },
      { new: true }
    );
    res.json(room);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
