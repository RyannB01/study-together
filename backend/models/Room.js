const mongoose = require('mongoose');

const participantSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: String,
  avatar: String,
  joinedAt: { type: Date, default: Date.now },
  isMuted: { type: Boolean, default: true },
  isTeacher: { type: Boolean, default: false },
});

const roomSchema = new mongoose.Schema({
  roomId: { type: String, unique: true, required: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  topic: { type: String, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  participants: [participantSchema],
  status: {
    type: String,
    enum: ['active', 'inactive', 'completed'],
    default: 'active',
  },
  currentPhase: {
    type: String,
    enum: ['teaching', 'qa', 'flashcards'],
    default: 'teaching',
  },
  lectureTranscript: { type: String, default: '' },
  subtopics: [String],
  currentLectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture' },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date },
});

// TTL index — room auto-deletes after expiresAt
roomSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Room', roomSchema);
