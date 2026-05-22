const express = require('express');
const {
  generateFlashcards,
  getFlashcards,
  updateProgress,
  getUserProgress,
} = require('../controllers/flashcardController');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/generate', auth, generateFlashcards);
router.get('/', getFlashcards);
router.post('/progress', auth, updateProgress);
router.get('/progress/user', auth, getUserProgress);

module.exports = router;
