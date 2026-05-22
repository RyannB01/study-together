const mongoose = require('mongoose');

const lectureSchema = new mongoose.Schema({
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  topic: { type: String, required: true },
  transcript: { type: String, default: '' },
  subtopics: [String],
  duration: { type: Number, default: 0 }, // seconds
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Lecture', lectureSchema);
