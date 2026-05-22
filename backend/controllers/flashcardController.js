const Flashcard = require('../models/Flashcard');
const UserProgress = require('../models/UserProgress');
const Lecture = require('../models/Lecture');
const User = require('../models/User');
const { CohereClient } = require('cohere-ai');

const cohere = new CohereClient({ token: process.env.COHERE_API_KEY });

/**
 * Generate 10-15 flashcards from a lecture transcript using Cohere.
 */
const createFlashcardsWithAI = async (transcript, topic) => {
  try {
    const response = await cohere.chat({
      model: 'command-a-03-2025',
      message: `Create 10-15 flashcards for studying the topic "${topic}". Each flashcard must have a clear question and a concise answer. Return ONLY a JSON array — no markdown, no explanation — with objects in this exact shape: { "question": "...", "answer": "...", "difficulty": "easy|medium|hard", "topic": "..." }.\n\nLecture content:\n${transcript.substring(0, 3000)}`,
      temperature: 0.4,
    });

    const content = response.text.trim();
    const match = content.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    return [];
  } catch (error) {
    console.error('Cohere flashcard generation error:', error.message);
    return [];
  }
};

exports.generateFlashcards = async (req, res) => {
  try {
    const { lectureId, roomId } = req.body;
    if (!lectureId) return res.status(400).json({ error: 'lectureId is required' });

    const lecture = await Lecture.findById(lectureId);
    if (!lecture) return res.status(404).json({ error: 'Lecture not found' });

    // Delete existing flashcards for this lecture to avoid duplicates
    await Flashcard.deleteMany({ lectureId });

    const cards = await createFlashcardsWithAI(lecture.transcript, lecture.topic);
    if (cards.length === 0) return res.status(500).json({ error: 'Failed to generate flashcards' });

    const saved = await Flashcard.insertMany(
      cards.map((card) => ({
        lectureId,
        roomId: roomId || lecture.roomId,
        question: card.question,
        answer: card.answer,
        difficulty: card.difficulty || 'medium',
        topic: card.topic || lecture.topic,
      }))
    );

    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getFlashcards = async (req, res) => {
  try {
    const { lectureId, roomId } = req.query;
    const query = {};
    if (lectureId) query.lectureId = lectureId;
    if (roomId) query.roomId = roomId;

    const flashcards = await Flashcard.find(query).sort({ difficulty: 1, createdAt: 1 });
    res.json(flashcards);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateProgress = async (req, res) => {
  try {
    const { flashcardId, correct } = req.body;
    if (!flashcardId) return res.status(400).json({ error: 'flashcardId is required' });

    let progress = await UserProgress.findOne({ userId: req.user.id, flashcardId });

    if (!progress) {
      progress = new UserProgress({ userId: req.user.id, flashcardId });
    }

    progress.attempts += 1;
    if (correct) progress.correct += 1;

    const pct = (progress.correct / progress.attempts) * 100;
    if (pct >= 80) progress.status = 'mastered';
    else if (pct >= 40) progress.status = 'learning';
    else progress.status = 'new';

    progress.lastReviewedAt = new Date();
    await progress.save();

    // Increment user flashcard stat
    await User.findByIdAndUpdate(req.user.id, { $inc: { 'statistics.flashcardsCompleted': 1 } });

    res.json(progress);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getUserProgress = async (req, res) => {
  try {
    const progress = await UserProgress.find({ userId: req.user.id }).populate('flashcardId');
    res.json(progress);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
