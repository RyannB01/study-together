import React, { useState, useEffect } from 'react';
import { authAPI, flashcardAPI } from '../utils/api';
import { FiBook, FiMic, FiLayers, FiAward, FiEdit2, FiSave } from 'react-icons/fi';
import '../styles/DashboardPage.css';

const StatCard = ({ icon, label, value, color }) => (
  <div className="stat-card" style={{ borderTopColor: color }}>
    <div className="stat-icon" style={{ color }}>{icon}</div>
    <div className="stat-value">{value}</div>
    <div className="stat-label">{label}</div>
  </div>
);

const DashboardPage = ({ user }) => {
  const [profile, setProfile] = useState(null);
  const [progress, setProgress] = useState([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', bio: '', expertise: '' });
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState('');

  const notify = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3000);
  };

  useEffect(() => {
    loadProfile();
    loadProgress();
  }, []);

  const loadProfile = async () => {
    try {
      const res = await authAPI.getProfile();
      setProfile(res.data);
      setForm({
        name: res.data.name || '',
        bio: res.data.bio || '',
        expertise: (res.data.expertise || []).join(', '),
      });
    } catch {
      notify('Failed to load profile');
    }
  };

  const loadProgress = async () => {
    try {
      const res = await flashcardAPI.getUserProgress();
      setProgress(res.data);
    } catch {}
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      const res = await authAPI.updateProfile({
        name: form.name,
        bio: form.bio,
        expertise: form.expertise.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setProfile(res.data);
      setEditing(false);
      notify('Profile updated!');
    } catch {
      notify('Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const masteredCount = progress.filter((p) => p.status === 'mastered').length;
  const learningCount = progress.filter((p) => p.status === 'learning').length;
  const totalAttempts = progress.reduce((sum, p) => sum + (p.attempts || 0), 0);

  if (!profile) {
    return (
      <div className="dashboard-loading">
        <div className="spinner" />
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      {notification && <div className="dashboard-notification">{notification}</div>}

      <h1 className="dashboard-title">My Dashboard</h1>

      {/* Profile card */}
      <div className="profile-card">
        <div className="profile-avatar-lg">
          {profile.name?.charAt(0).toUpperCase()}
        </div>
        <div className="profile-info">
          {editing ? (
            <div className="profile-edit-form">
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your name"
                className="edit-input"
              />
              <textarea
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Short bio..."
                rows={2}
                className="edit-input"
              />
              <input
                type="text"
                value={form.expertise}
                onChange={(e) => setForm({ ...form, expertise: e.target.value })}
                placeholder="Expertise (comma-separated)"
                className="edit-input"
              />
              <div className="edit-actions">
                <button className="btn-outline" onClick={() => setEditing(false)}>Cancel</button>
                <button className="btn-primary" onClick={saveProfile} disabled={saving}>
                  <FiSave /> {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <h2>{profile.name}</h2>
              <p className="profile-email">{profile.email}</p>
              {profile.bio && <p className="profile-bio">{profile.bio}</p>}
              {profile.expertise?.length > 0 && (
                <div className="expertise-chips">
                  {profile.expertise.map((e, i) => (
                    <span key={i} className="expertise-chip">{e}</span>
                  ))}
                </div>
              )}
              <button className="btn-outline edit-btn" onClick={() => setEditing(true)}>
                <FiEdit2 /> Edit Profile
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stats */}
      <h2 className="section-heading">Activity Stats</h2>
      <div className="stats-grid">
        <StatCard
          icon={<FiBook />}
          label="Rooms Joined"
          value={profile.statistics?.roomsJoined || 0}
          color="#6366f1"
        />
        <StatCard
          icon={<FiMic />}
          label="Lectures Given"
          value={profile.statistics?.lecturesGiven || 0}
          color="#22c55e"
        />
        <StatCard
          icon={<FiLayers />}
          label="Flashcards Reviewed"
          value={totalAttempts}
          color="#f59e0b"
        />
        <StatCard
          icon={<FiAward />}
          label="Cards Mastered"
          value={masteredCount}
          color="#ef4444"
        />
      </div>

      {/* Flashcard progress */}
      {progress.length > 0 && (
        <>
          <h2 className="section-heading">Flashcard Progress</h2>
          <div className="progress-summary">
            <div className="progress-bar-container">
              <div className="progress-bar-label">
                <span>Mastered</span>
                <span>{masteredCount} / {progress.length}</span>
              </div>
              <div className="progress-bar-track">
                <div
                  className="progress-bar-fill mastered"
                  style={{ width: `${(masteredCount / progress.length) * 100}%` }}
                />
              </div>
            </div>
            <div className="progress-bar-container">
              <div className="progress-bar-label">
                <span>Learning</span>
                <span>{learningCount} / {progress.length}</span>
              </div>
              <div className="progress-bar-track">
                <div
                  className="progress-bar-fill learning"
                  style={{ width: `${(learningCount / progress.length) * 100}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flashcard-progress-list">
            {progress.slice(0, 10).map((p) => (
              <div key={p._id} className="progress-item">
                <div className="progress-item-question">
                  {p.flashcardId?.question || 'Flashcard'}
                </div>
                <div className="progress-item-meta">
                  <span className={`status-badge status-${p.status}`}>{p.status}</span>
                  <span className="attempts-info">
                    {p.correct}/{p.attempts} correct
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default DashboardPage;
