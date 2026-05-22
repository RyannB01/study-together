import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { roomAPI } from '../utils/api';
import StudyRoom from '../components/StudyRoom';
import '../styles/RoomPage.css';

const RoomPage = ({ user }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    joinAndLoad();
  }, [id]);

  const joinAndLoad = async () => {
    try {
      await roomAPI.joinRoom(id);
      setLoading(false);
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to join room';
      setError(msg);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="room-page-loading">
        <div className="spinner" />
        <p>Joining room...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="room-page-error">
        <h2>Could not join room</h2>
        <p>{error}</p>
        <button className="btn-primary" onClick={() => navigate('/rooms')}>
          Back to Rooms
        </button>
      </div>
    );
  }

  return <StudyRoom roomId={id} user={user} />;
};

export default RoomPage;
