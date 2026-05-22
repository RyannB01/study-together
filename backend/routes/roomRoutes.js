const express = require('express');
const {
  createRoom,
  getAllRooms,
  getRoomById,
  getRoomByRoomId,
  joinRoom,
  leaveRoom,
  updatePhase,
  updateMuteStatus,
  updateLectureInfo,
} = require('../controllers/roomController');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/', auth, createRoom);
router.get('/', getAllRooms);
router.get('/by-room-id/:roomId', getRoomByRoomId);
router.get('/:id', getRoomById);
router.post('/:id/join', auth, joinRoom);
router.post('/:id/leave', auth, leaveRoom);
router.put('/:id/phase', auth, updatePhase);
router.put('/:id/mute', auth, updateMuteStatus);
router.put('/:id/lecture-info', auth, updateLectureInfo);

module.exports = router;
