import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { roomAPI } from '../utils/api';
import { FiPlus, FiUsers, FiBook, FiArrowRight, FiSearch, FiX } from 'react-icons/fi';
import '../styles/RoomsPage.css';

const PHASE_LABELS = { teaching: '📖 Teaching', qa: '❓ Q&A', flashcards: '🃏 Flashcards' };

const RoomsPage = ({ user }) => {
  const [rooms, setRooms] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', topic: '', description: '' });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadRooms();
    const interval = setInterval(loadRooms, 15000); // refresh every 15s
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      rooms.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.topic.toLowerCase().includes(q) ||
          r.description?.toLowerCase().includes(q)
      )
    );
  }, [search, rooms]);

  const loadRooms = async () => {
    try {
      const res = await roomAPI.getRooms();
      setRooms(res.data);
      setFiltered(res.data);
    } catch {
      setError('Failed to load rooms');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (room) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await roomAPI.joinRoom(room._id);
      navigate(`/room/${room._id}`);
    } catch {
      setError('Failed to join room');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.topic.trim()) return;
    setCreating(true);
    try {
      const res = await roomAPI.createRoom(form);
      navigate(`/room/${res.data._id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create room');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="rooms-page">
      <div className="rooms-header">
        <div>
          <h1>Study Rooms</h1>
          <p>{rooms.length} active room{rooms.length !== 1 ? 's' : ''}</p>
        </div>
        {user && (
          <button className="btn-primary" onClick={() => setShowCreate(true)}>
            <FiPlus /> Create Room
          </button>
        )}
      </div>

      {error && (
        <div className="rooms-error">
          {error}
          <button onClick={() => setError('')}><FiX /></button>
        </div>
      )}

      {/* Search */}
      <div className="rooms-search">
        <FiSearch className="search-icon" />
        <input
          type="text"
          placeholder="Search by topic or room name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button className="clear-search" onClick={() => setSearch('')}><FiX /></button>
        )}
      </div>

      {/* Room grid */}
      {loading ? (
        <div className="rooms-loading">
          {[1, 2, 3, 4].map((i) => <div key={i} className="room-skeleton" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rooms-empty">
          <FiBook size={48} />
          <h3>{search ? 'No rooms match your search' : 'No active rooms yet'}</h3>
          {user && !search && (
            <button className="btn-primary" onClick={() => setShowCreate(true)}>
              <FiPlus /> Create the first room
            </button>
          )}
          {!user && (
            <p><Link to="/register">Sign up</Link> to create a room.</p>
          )}
        </div>
      ) : (
        <div className="rooms-grid">
          {filtered.map((room) => (
            <div key={room._id} className="room-card">
              <div className="room-card-header">
                <span className={`phase-tag phase-${room.currentPhase}`}>
                  {PHASE_LABELS[room.currentPhase]}
                </span>
                <span className="room-participants">
                  <FiUsers /> {room.participants?.length || 0}
                </span>
              </div>
              <h3 className="room-card-name">{room.name}</h3>
              <p className="room-card-topic">{room.topic}</p>
              {room.description && (
                <p className="room-card-desc">{room.description}</p>
              )}
              <div className="room-card-footer">
                <div className="room-creator">
                  <div className="creator-avatar">
                    {(room.createdBy?.name || 'U').charAt(0).toUpperCase()}
                  </div>
                  <span>{room.createdBy?.name}</span>
                </div>
                <button className="join-btn" onClick={() => handleJoin(room)}>
                  Join <FiArrowRight />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create room modal */}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create Study Room</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>
                <FiX />
              </button>
            </div>
            <form onSubmit={handleCreate} className="create-form">
              <div className="form-group">
                <label htmlFor="room-name">Room Name *</label>
                <input
                  id="room-name"
                  type="text"
                  placeholder="e.g. Biology Study Group"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="room-topic">Topic *</label>
                <input
                  id="room-topic"
                  type="text"
                  placeholder="e.g. Photosynthesis"
                  value={form.topic}
                  onChange={(e) => setForm({ ...form, topic: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="room-desc">Description</label>
                <textarea
                  id="room-desc"
                  rows={3}
                  placeholder="What will you cover in this session?"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-outline" onClick={() => setShowCreate(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : <><FiPlus /> Create Room</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomsPage;
