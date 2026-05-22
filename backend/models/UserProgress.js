const mongoose = require('mongoose');

const userProgressSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  flashcardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Flashcard', required: true },
  status: {
    type: String,
    enum: ['new', 'learning', 'mastered'],
    default: 'new',
  },
  attempts: { type: Number, default: 0 },
  correct: { type: Number, default: 0 },
  lastReviewedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

// Compound index so each user has one progress record per flashcard
userProgressSchema.index({ userId: 1, flashcardId: 1 }, { unique: true });

module.exports = mongoose.model('UserProgress', userProgressSchema);
