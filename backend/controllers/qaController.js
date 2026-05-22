const Question = require('../models/Question');

exports.askQuestion = async (req, res) => {
  try {
    const { roomId, question, relatedSubtopic } = req.body;
    if (!roomId || !question) return res.status(400).json({ error: 'roomId and question are required' });

    const newQuestion = new Question({
      roomId,
      askedBy: req.user.id,
      question,
      relatedSubtopic: relatedSubtopic || '',
    });

    await newQuestion.save();
    await newQuestion.populate('askedBy', 'name avatar');

    res.status(201).json(newQuestion);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getQuestions = async (req, res) => {
  try {
    const questions = await Question.find({ roomId: req.params.roomId })
      .populate('askedBy', 'name avatar')
      .populate('answeredBy', 'name avatar')
      .sort({ upvotes: -1, createdAt: -1 });
    res.json(questions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.answerQuestion = async (req, res) => {
  try {
    const { answer } = req.body;
    if (!answer) return res.status(400).json({ error: 'Answer is required' });

    const question = await Question.findByIdAndUpdate(
      req.params.id,
      { answer, answeredBy: req.user.id, isAnswered: true },
      { new: true }
    )
      .populate('askedBy', 'name avatar')
      .populate('answeredBy', 'name avatar');

    if (!question) return res.status(404).json({ error: 'Question not found' });
    res.json(question);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.upvoteQuestion = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ error: 'Question not found' });

    // Prevent duplicate upvotes
    const alreadyUpvoted = question.upvotedBy.some((id) => id.toString() === req.user.id);
    if (alreadyUpvoted) return res.status(400).json({ error: 'Already upvoted' });

    question.upvotes += 1;
    question.upvotedBy.push(req.user.id);
    await question.save();

    res.json(question);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
