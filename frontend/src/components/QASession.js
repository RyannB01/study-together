import React, { useState, useEffect, useRef } from 'react';
import { qaAPI } from '../utils/api';
import { FiThumbsUp, FiSend, FiCheckCircle, FiMessageCircle } from 'react-icons/fi';
import '../styles/QASession.css';

const QASession = ({ roomId, subtopics, user, socket, isTeacher }) => {
  const [questions, setQuestions] = useState([]);
  const [newQuestion, setNewQuestion] = useState('');
  const [selectedSubtopic, setSelectedSubtopic] = useState('');
  const [answerInputs, setAnswerInputs] = useState({});
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState('');
  const listEndRef = useRef(null);

  const notify = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3000);
  };

  useEffect(() => {
    loadQuestions();
  }, [roomId]);

  useEffect(() => {
    if (!socket) return;

    const handleNewQuestion = (q) => {
      setQuestions((prev) => [q, ...prev]);
    };
    const handleUpdated = (q) => {
      setQuestions((prev) => prev.map((item) => (item._id === q._id ? q : item)));
    };

    socket.on('newQuestion', handleNewQuestion);
    socket.on('questionUpdated', handleUpdated);

    return () => {
      socket.off('newQuestion', handleNewQuestion);
      socket.off('questionUpdated', handleUpdated);
    };
  }, [socket]);

  const loadQuestions = async () => {
    try {
      const res = await qaAPI.getQuestions(roomId);
      setQuestions(res.data);
    } catch {
      notify('Failed to load questions');
    }
  };

  const askQuestion = async () => {
    if (!newQuestion.trim()) return;
    setLoading(true);
    try {
      const res = await qaAPI.askQuestion({
        roomId,
        question: newQuestion.trim(),
        relatedSubtopic: selectedSubtopic,
      });
      socket?.emit('questionAsked', { roomId, question: res.data });
      setQuestions((prev) => [res.data, ...prev]);
      setNewQuestion('');
      setSelectedSubtopic('');
      notify('Question posted!');
    } catch {
      notify('Failed to post question');
    } finally {
      setLoading(false);
    }
  };

  const answerQuestion = async (questionId) => {
    const answer = answerInputs[questionId]?.trim();
    if (!answer) return;
    try {
      const res = await qaAPI.answerQuestion(questionId, answer);
      socket?.emit('questionAnswered', { roomId, question: res.data });
      setQuestions((prev) => prev.map((q) => (q._id === questionId ? res.data : q)));
      setAnswerInputs((prev) => ({ ...prev, [questionId]: '' }));
      notify('Answer posted!');
    } catch {
      notify('Failed to post answer');
    }
  };

  const upvoteQuestion = async (questionId) => {
    try {
      const res = await qaAPI.upvoteQuestion(questionId);
      socket?.emit('questionUpvoted', { roomId, question: res.data });
      setQuestions((prev) => prev.map((q) => (q._id === questionId ? res.data : q)));
    } catch {
      notify('Already upvoted');
    }
  };

  return (
    <div className="qa-session">
      {notification && <div className="qa-notification">{notification}</div>}

      <div className="qa-header">
        <FiMessageCircle />
        <h3>Q&A Session</h3>
        <span className="qa-count">{questions.length} questions</span>
      </div>

      {/* Subtopic filter chips */}
      {subtopics.length > 0 && (
        <div className="subtopic-filter">
          <span className="filter-label">Filter by subtopic:</span>
          <div className="subtopic-chips">
            <button
              className={`subtopic-chip ${selectedSubtopic === '' ? 'active' : ''}`}
              onClick={() => setSelectedSubtopic('')}
            >
              All
            </button>
            {subtopics.map((s, i) => (
              <button
                key={i}
                className={`subtopic-chip ${selectedSubtopic === s ? 'active' : ''}`}
                onClick={() => setSelectedSubtopic(selectedSubtopic === s ? '' : s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Ask a question */}
      <div className="ask-box">
        {subtopics.length > 0 && (
          <select
            className="subtopic-select"
            value={selectedSubtopic}
            onChange={(e) => setSelectedSubtopic(e.target.value)}
          >
            <option value="">Select subtopic (optional)</option>
            {subtopics.map((s, i) => (
              <option key={i} value={s}>{s}</option>
            ))}
          </select>
        )}
        <div className="ask-input-row">
          <textarea
            className="ask-textarea"
            rows={2}
            placeholder="Ask a question about the lecture..."
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                askQuestion();
              }
            }}
          />
          <button
            className="ask-send-btn"
            onClick={askQuestion}
            disabled={loading || !newQuestion.trim()}
            aria-label="Send question"
          >
            <FiSend />
          </button>
        </div>
      </div>

      {/* Questions list */}
      <div className="questions-list">
        {questions.length === 0 ? (
          <div className="empty-state">
            <FiMessageCircle size={40} />
            <p>No questions yet. Be the first to ask!</p>
          </div>
        ) : (
          questions
            .filter((q) => !selectedSubtopic || q.relatedSubtopic === selectedSubtopic)
            .map((q) => (
              <div key={q._id} className={`question-card ${q.isAnswered ? 'answered' : ''}`}>
                <div className="question-top">
                  <div className="question-asker">
                    <div className="asker-avatar">
                      {(q.askedBy?.name || 'U').charAt(0).toUpperCase()}
                    </div>
                    <span className="asker-name">{q.askedBy?.name || 'Anonymous'}</span>
                    {q.relatedSubtopic && (
                      <span className="question-subtopic">{q.relatedSubtopic}</span>
                    )}
                  </div>
                  <button
                    className="upvote-btn"
                    onClick={() => upvoteQuestion(q._id)}
                    aria-label="Upvote"
                  >
                    <FiThumbsUp /> {q.upvotes}
                  </button>
                </div>

                <p className="question-text">{q.question}</p>

                {q.isAnswered ? (
                  <div className="answer-block">
                    <div className="answer-header">
                      <FiCheckCircle className="answered-icon" />
                      <span>Answered by {q.answeredBy?.name || 'Someone'}</span>
                    </div>
                    <p className="answer-text">{q.answer}</p>
                  </div>
                ) : (
                  <div className="answer-input-block">
                    <textarea
                      className="answer-textarea"
                      rows={2}
                      placeholder="Write an answer..."
                      value={answerInputs[q._id] || ''}
                      onChange={(e) =>
                        setAnswerInputs((prev) => ({ ...prev, [q._id]: e.target.value }))
                      }
                    />
                    <button
                      className="answer-submit-btn"
                      onClick={() => answerQuestion(q._id)}
                      disabled={!answerInputs[q._id]?.trim()}
                    >
                      Answer
                    </button>
                  </div>
                )}
              </div>
            ))
        )}
        <div ref={listEndRef} />
      </div>
    </div>
  );
};

export default QASession;
