const express = require('express');
const { askQuestion, getQuestions, answerQuestion, upvoteQuestion } = require('../controllers/qaController');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/', auth, askQuestion);
router.get('/:roomId', getQuestions);
router.put('/:id/answer', auth, answerQuestion);
router.put('/:id/upvote', auth, upvoteQuestion);

module.exports = router;
