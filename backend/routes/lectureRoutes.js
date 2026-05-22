const express = require('express');
const { saveLecture, getLecturesByRoom, getLectureById } = require('../controllers/lectureController');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/', auth, saveLecture);
router.get('/room/:roomId', getLecturesByRoom);
router.get('/:id', getLectureById);

module.exports = router;
