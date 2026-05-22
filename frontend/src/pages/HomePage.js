import React from 'react';
import { Link } from 'react-router-dom';
import { FiUsers, FiMic, FiMessageSquare, FiLayers, FiArrowRight } from 'react-icons/fi';
import '../styles/HomePage.css';

const features = [
  {
    icon: <FiMic size={32} />,
    title: 'Live Teaching Rooms',
    desc: 'Join a study room where one student teaches while others listen. Audio/video powered by Agora.',
  },
  {
    icon: <FiMessageSquare size={32} />,
    title: 'AI-Powered Q&A',
    desc: 'After the lecture, AI extracts subtopics. Students ask questions and peers answer in real time.',
  },
  {
    icon: <FiLayers size={32} />,
    title: 'Smart Flashcards',
    desc: 'AI generates flashcards from the lecture transcript. Track your mastery with spaced repetition.',
  },
  {
    icon: <FiUsers size={32} />,
    title: 'Collaborative Learning',
    desc: 'Real-time presence, mute controls, upvoting, and live transcript sharing for everyone.',
  },
];

const HomePage = ({ user }) => (
  <div className="home-page">
    {/* Hero */}
    <section className="hero">
      <div className="hero-content">
        <h1 className="hero-title">
          Learn Together,<br />
          <span className="hero-accent">Grow Together</span>
        </h1>
        <p className="hero-subtitle">
          A peer-to-peer study platform where students teach each other, ask questions,
          and practice with AI-generated flashcards — all in one room.
        </p>
        <div className="hero-actions">
          {user ? (
            <Link to="/rooms" className="btn-primary btn-lg">
              Browse Rooms <FiArrowRight />
            </Link>
          ) : (
            <>
              <Link to="/register" className="btn-primary btn-lg">
                Get Started <FiArrowRight />
              </Link>
              <Link to="/login" className="btn-outline btn-lg">
                Sign In
              </Link>
            </>
          )}
        </div>
      </div>
      <div className="hero-visual">
        <div className="hero-card">
          <div className="hero-card-phase">📖 Teaching Phase</div>
          <div className="hero-card-row">
            <div className="hero-avatar teacher">T</div>
            <div className="hero-card-info">
              <strong>Alex is teaching</strong>
              <span>Photosynthesis — Biology 101</span>
            </div>
          </div>
          <div className="hero-card-phase" style={{ marginTop: 12 }}>❓ Q&A Phase</div>
          <div className="hero-card-question">
            "What is the role of chlorophyll?"
            <span className="upvote-mini">▲ 5</span>
          </div>
          <div className="hero-card-phase" style={{ marginTop: 12 }}>🃏 Flashcard Phase</div>
          <div className="hero-card-flashcard">
            Q: What does ATP stand for?
          </div>
        </div>
      </div>
    </section>

    {/* Features */}
    <section className="features-section">
      <h2 className="section-title">Everything you need to study smarter</h2>
      <div className="features-grid">
        {features.map((f, i) => (
          <div key={i} className="feature-card">
            <div className="feature-icon">{f.icon}</div>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </div>
        ))}
      </div>
    </section>

    {/* How it works */}
    <section className="how-section">
      <h2 className="section-title">How it works</h2>
      <div className="steps">
        {[
          { num: '1', title: 'Create or join a room', desc: 'Pick a topic and invite your study group.' },
          { num: '2', title: 'Teach the topic', desc: 'One student presents while others listen. Transcript is captured live.' },
          { num: '3', title: 'AI extracts subtopics', desc: 'When the lecture ends, AI identifies the key concepts covered.' },
          { num: '4', title: 'Q&A session', desc: 'Students ask questions tagged to subtopics. Peers answer in real time.' },
          { num: '5', title: 'Practice with flashcards', desc: 'AI generates flashcards from the lecture. Track your mastery.' },
        ].map((s) => (
          <div key={s.num} className="step">
            <div className="step-num">{s.num}</div>
            <div className="step-content">
              <h4>{s.title}</h4>
              <p>{s.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>

    {/* CTA */}
    {!user && (
      <section className="cta-section">
        <h2>Ready to study smarter?</h2>
        <p>Start learning with your peers today.</p>
        <Link to="/register" className="btn-primary btn-lg">
          Create Account <FiArrowRight />
        </Link>
      </section>
    )}
  </div>
);

export default HomePage;
