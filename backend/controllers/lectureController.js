const Lecture = require('../models/Lecture');
const Room = require('../models/Room');
const User = require('../models/User');
const { CohereClient } = require('cohere-ai');

const cohere = new CohereClient({ token: process.env.COHERE_API_KEY });

/**
 * Use Cohere to extract 5-7 subtopics from a lecture transcript.
 * Falls back to an empty array if the API call fails.
 */
const extractSubtopics = async (transcript, topic) => {
  try {
    const response = await cohere.chat({
      model: 'command-a-03-2025',
      message: `Extract 5-7 main subtopics from this lecture on "${topic}". Return ONLY a JSON array of short strings, no explanation, no markdown.\n\nTranscript:\n${transcript.substring(0, 3000)}`,
      temperature: 0.3,
    });

    const content = response.text.trim();
    const match = content.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    return [];
  } catch (error) {
    console.error('Cohere subtopic extraction error:', error.message);
    return [];
  }
};

exports.saveLecture = async (req, res) => {
  try {
    const { roomId, topic, transcript, duration } = req.body;

    const room = await Room.findById(roomId);
    if (!room) return res.status(404).json({ error: 'Room not found' });

    // Extract subtopics via AI
    const subtopics = transcript ? await extractSubtopics(transcript, topic) : [];

    const lecture = new Lecture({
      roomId,
      teacherId: req.user.id,
      topic,
      transcript,
      subtopics,
      duration: duration || 0,
    });

    await lecture.save();

    // Update room with transcript, subtopics, and lecture reference
    room.lectureTranscript = transcript;
    room.subtopics = subtopics;
    room.currentLectureId = lecture._id;
    await room.save();

    // Increment teacher stats
    await User.findByIdAndUpdate(req.user.id, { $inc: { 'statistics.lecturesGiven': 1 } });

    res.status(201).json(lecture);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getLecturesByRoom = async (req, res) => {
  try {
    const lectures = await Lecture.find({ roomId: req.params.roomId })
      .populate('teacherId', 'name avatar')
      .sort({ createdAt: -1 });
    res.json(lectures);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getLectureById = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.id).populate('teacherId', 'name avatar');
    if (!lecture) return res.status(404).json({ error: 'Lecture not found' });
    res.json(lecture);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
