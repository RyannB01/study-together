import React, { useState, useEffect, useRef, useCallback } from 'react';
import AgoraRTC from 'agora-rtc-sdk-ng';
import { roomAPI, tokenAPI, lectureAPI } from '../utils/api';
import { initSocket } from '../utils/socketClient';
import QASession from './QASession';
import FlashcardPractice from './FlashcardPractice';
import {
  FiMic, FiMicOff, FiVideo, FiVideoOff, FiPhoneOff,
  FiUsers, FiMessageSquare, FiLayers, FiCircle, FiLink,
} from 'react-icons/fi';
import '../styles/StudyRoom.css';

const AGORA_APP_ID = process.env.REACT_APP_AGORA_APP_ID;

const StudyRoom = ({ roomId, user }) => {
  const [room, setRoom] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [isMuted, setIsMuted] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [currentPhase, setCurrentPhase] = useState('teaching');
  const [isTeacher, setIsTeacher] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [subtopics, setSubtopics] = useState([]);

  // Speech recognition ref
  const recognitionRef = useRef(null);
  // Ref so the recognition.onend callback knows current recording state
  const isRecordingRef = useRef(false);
  const [currentLectureId, setCurrentLectureId] = useState(null);
  const [notification, setNotification] = useState('');
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isSavingLecture, setIsSavingLecture] = useState(false);

  // Refs for values needed inside socket/agora callbacks
  const agoraClientRef = useRef(null);
  const localAudioTrackRef = useRef(null);
  const localVideoTrackRef = useRef(null);
  const socketRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteContainerRef = useRef(null);
  const recordingTimerRef = useRef(null);
  const lectureStartTimeRef = useRef(null);
  // Keep a ref to isTeacher so socket listeners always see the latest value
  const isTeacherRef = useRef(false);
  // Track whether the user intentionally left (vs page refresh)
  const intentionalLeaveRef = useRef(false);

  const notify = useCallback((msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3000);
  }, []);

  // ── Load room data ──────────────────────────────────────────────────────────
  const loadRoom = useCallback(async () => {
    try {
      const res = await roomAPI.getRoomById(roomId);
      const data = res.data;
      setRoom(data);
      setParticipants(data.participants || []);
      setCurrentPhase(data.currentPhase || 'teaching');
      setSubtopics(data.subtopics || []);
      if (data.currentLectureId) setCurrentLectureId(data.currentLectureId);

      const teacherId =
        typeof data.createdBy === 'object' ? data.createdBy._id : data.createdBy;
      const teacher = teacherId === user.id;
      setIsTeacher(teacher);
      isTeacherRef.current = teacher;

      // Restore transcript if room has one saved
      if (data.lectureTranscript) setTranscript(data.lectureTranscript);
    } catch {
      notify('Failed to load room');
    }
  }, [roomId, user.id, notify]);

  // ── Agora setup ─────────────────────────────────────────────────────────────
  const initAgora = useCallback(async () => {
    if (!AGORA_APP_ID) {
      notify('Agora App ID not configured — audio/video disabled');
      return;
    }
    try {
      AgoraRTC.setLogLevel(4);
      const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });

      client.on('user-published', async (remoteUser, mediaType) => {
        await client.subscribe(remoteUser, mediaType);
        if (mediaType === 'video') {
          const container = document.createElement('div');
          container.id = `remote-${remoteUser.uid}`;
          container.className = 'remote-video-tile';
          remoteContainerRef.current?.appendChild(container);
          remoteUser.videoTrack?.play(container);
        }
        if (mediaType === 'audio') remoteUser.audioTrack?.play();
      });

      client.on('user-unpublished', (remoteUser) => {
        document.getElementById(`remote-${remoteUser.uid}`)?.remove();
      });

      const tokenRes = await tokenAPI.generateToken({ roomId, userId: user.id });
      const { token, uid } = tokenRes.data;

      await client.join(AGORA_APP_ID, roomId, token, uid);

      const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      localAudioTrackRef.current = audioTrack;
      await audioTrack.setEnabled(false); // start muted

      agoraClientRef.current = client;
      await client.publish([audioTrack]);

      notify('Connected to room');
    } catch (err) {
      console.error('Agora error:', err);
      notify('Audio/video connection failed — check mic permissions');
    }
  }, [roomId, user.id, notify]);

  // ── Socket setup ────────────────────────────────────────────────────────────
  const initSocketConnection = useCallback(() => {
    const socket = initSocket();
    socketRef.current = socket;

    socket.emit('joinRoom', { roomId, userId: user.id, userName: user.name });

    socket.on('userJoined', ({ participants: p, message }) => {
      setParticipants(p || []);
      notify(message);
    });

    socket.on('userLeft', ({ message }) => notify(message));

    socket.on('phaseChanged', ({ phase, subtopics: st, lectureId }) => {
      setCurrentPhase(phase);
      if (st && st.length > 0) setSubtopics(st);
      if (lectureId) setCurrentLectureId(lectureId);
      const labels = { teaching: 'Teaching', qa: 'Q&A Session', flashcards: 'Flashcard Practice' };
      notify(`Phase: ${labels[phase] || phase}`);
    });

    socket.on('muteStatusChanged', ({ userId, isMuted: muted }) => {
      if (userId === user.id) {
        setIsMuted(muted);
        try {
          if (localAudioTrackRef.current) {
            localAudioTrackRef.current.setEnabled(!muted);
          }
        } catch (e) {
          console.warn('setEnabled failed:', e.message);
        }
      }
    });

    socket.on('muteAll', ({ exceptUserId }) => {
      if (user.id !== exceptUserId) {
        setIsMuted(true);
        try {
          if (localAudioTrackRef.current) {
            localAudioTrackRef.current.setEnabled(false);
          }
        } catch (e) {
          console.warn('setEnabled failed:', e.message);
        }
      }
    });

    // Use ref so this always has the latest isTeacher value
    socket.on('transcriptUpdated', ({ transcript: t }) => {
      if (!isTeacherRef.current) {
        setTranscript(t);
      }
    });

    socket.on('participantsUpdated', ({ participants: p }) => {
      setParticipants(p || []);
    });

    // Re-join the socket room on reconnect so broadcasts keep working
    socket.on('reconnect', () => {
      socket.emit('joinRoom', { roomId, userId: user.id, userName: user.name });
    });
  }, [roomId, user.id, user.name, notify]);

  useEffect(() => {
    loadRoom();
  }, [loadRoom]);

  useEffect(() => {
    initAgora();
    initSocketConnection();

    // Only call leaveRoom API on actual page close/navigation away,
    // NOT on React re-renders or refresh (refresh will rejoin via joinRoom)
    const handleBeforeUnload = () => {
      // No-op: we don't remove participants on refresh/close.
      // The Leave button handles intentional exits.
      // Stale participants are cleaned up when the teacher ends the session.
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      // Only clean up Agora/socket on unmount, don't call leaveRoom
      // (leaveRoom is only called via the Leave button)
      localAudioTrackRef.current?.close();
      localVideoTrackRef.current?.close();
      agoraClientRef.current?.leave().catch(() => {});
      clearInterval(recordingTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Controls ────────────────────────────────────────────────────────────────
  const toggleMute = async () => {
    if (!isTeacher && currentPhase === 'teaching') {
      notify('Only the teacher can speak during the lecture');
      return;
    }
    const newMuted = !isMuted;
    try {
      if (localAudioTrackRef.current) {
        await localAudioTrackRef.current.setEnabled(!newMuted);
      }
    } catch (e) {
      console.warn('setEnabled failed:', e.message);
    }
    setIsMuted(newMuted);
    socketRef.current?.emit('toggleMute', { roomId, userId: user.id, isMuted: newMuted });
  };

  const toggleCamera = async () => {
    try {
      if (!isCameraOn) {
        const videoTrack = await AgoraRTC.createCameraVideoTrack();
        localVideoTrackRef.current = videoTrack;
        videoTrack.play(localVideoRef.current);
        await agoraClientRef.current?.publish([videoTrack]);
        setIsCameraOn(true);
      } else {
        localVideoTrackRef.current?.stop();
        localVideoTrackRef.current?.close();
        await agoraClientRef.current?.unpublish([localVideoTrackRef.current]);
        localVideoTrackRef.current = null;
        setIsCameraOn(false);
      }
    } catch {
      notify('Camera toggle failed — check camera permissions');
    }
  };

  const startRecording = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      notify('Speech recognition not supported — use Chrome or Edge, or type manually.');
      // Still start the timer so the teacher can type manually
      setIsRecording(true);
      setRecordingSeconds(0);
      lectureStartTimeRef.current = Date.now();
      recordingTimerRef.current = setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;       // keep listening
    recognition.interimResults = true;   // show words as they're spoken
    recognition.lang = 'en-US';

    let finalTranscript = transcript; // start from existing text

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += text + ' ';
        } else {
          interim = text;
        }
      }
      const displayed = finalTranscript + interim;
      setTranscript(displayed);
      // Broadcast live to students
      socketRef.current?.emit('transcriptUpdate', { roomId, transcript: displayed });
    };

    recognition.onerror = (e) => {
      if (e.error !== 'no-speech') {
        notify(`Speech error: ${e.error}`);
      }
    };

    // Auto-restart if it stops (browser cuts off after ~60s of silence)
    recognition.onend = () => {
      if (isRecordingRef.current) {
        recognition.start();
      }
    };

    recognition.start();
    recognitionRef.current = recognition;

    isRecordingRef.current = true;
    setIsRecording(true);
    setRecordingSeconds(0);
    lectureStartTimeRef.current = Date.now();
    recordingTimerRef.current = setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
    notify('Recording started — speak now');
  };

  const stopRecordingAndSave = async () => {
    // Stop speech recognition
    isRecordingRef.current = false;
    recognitionRef.current?.stop();
    recognitionRef.current = null;

    clearInterval(recordingTimerRef.current);
    setIsRecording(false);
    setIsSavingLecture(true);

    try {
      const duration = Math.round((Date.now() - lectureStartTimeRef.current) / 1000);
      const res = await lectureAPI.saveLecture({
        roomId,
        topic: room?.topic || 'Lecture',
        transcript,
        duration,
      });

      const lecture = res.data;
      // Use fresh values from API response — not stale state
      const freshSubtopics = lecture.subtopics || [];
      const freshLectureId = lecture._id;

      setCurrentLectureId(freshLectureId);
      setSubtopics(freshSubtopics);

      await roomAPI.updateLectureInfo(roomId, {
        lectureTranscript: transcript,
        subtopics: freshSubtopics,
        currentLectureId: freshLectureId,
      });

      // Broadcast fresh subtopics + lectureId to all participants
      socketRef.current?.emit('phaseChange', {
        roomId,
        phase: currentPhase,
        subtopics: freshSubtopics,
        lectureId: freshLectureId,
      });

      notify(`Lecture saved! ${freshSubtopics.length} subtopics extracted by AI.`);
    } catch {
      notify('Failed to save lecture');
    } finally {
      setIsSavingLecture(false);
    }
  };

  const changePhase = async (phase) => {
    try {
      await roomAPI.updatePhase(roomId, phase);
      setCurrentPhase(phase);

      if (phase === 'teaching') {
        socketRef.current?.emit('muteAll', { roomId, exceptUserId: user.id });
      }

      // Always pass the latest subtopics and lectureId from state
      socketRef.current?.emit('phaseChange', {
        roomId,
        phase,
        subtopics: subtopics,
        lectureId: currentLectureId,
      });
    } catch {
      notify('Failed to change phase');
    }
  };

  const copyRoomLink = () => {
    navigator.clipboard.writeText(window.location.href);
    notify('Room link copied! Share it with others to invite them.');
  };

  // Intentional leave — removes from room permanently
  const handleLeave = async () => {
    intentionalLeaveRef.current = true;
    isRecordingRef.current = false;
    recognitionRef.current?.stop();
    clearInterval(recordingTimerRef.current);
    localAudioTrackRef.current?.close();
    localVideoTrackRef.current?.close();
    try { await agoraClientRef.current?.leave(); } catch {}
    socketRef.current?.emit('leaveRoom', { roomId, userId: user.id, userName: user.name });
    try { await roomAPI.leaveRoom(roomId); } catch {}
    window.location.href = '/rooms';
  };

  const formatTime = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const phaseLabels = { teaching: '📖 Teaching', qa: '❓ Q&A', flashcards: '🃏 Flashcards' };

  return (
    <div className="study-room">
      {notification && <div className="notification-toast">{notification}</div>}

      {/* Header */}
      <div className="room-header">
        <div className="room-title-area">
          <h2>{room?.name || 'Loading...'}</h2>
          <span className="room-topic">{room?.topic}</span>
        </div>
        <div className="room-meta">
          <button className="invite-btn" onClick={copyRoomLink} title="Copy invite link">
            <FiLink /> Invite
          </button>
          <span className={`phase-badge phase-${currentPhase}`}>
            {phaseLabels[currentPhase]}
          </span>
          <span className="participant-count">
            <FiUsers /> {participants.length}
          </span>
        </div>
      </div>

      {/* Phase controls — teacher only */}
      {isTeacher && (
        <div className="phase-controls">
          <span className="phase-label">Session Phase:</span>
          {['teaching', 'qa', 'flashcards'].map((p) => (
            <button
              key={p}
              className={`phase-btn ${currentPhase === p ? 'active' : ''}`}
              onClick={() => changePhase(p)}
            >
              {phaseLabels[p]}
            </button>
          ))}
        </div>
      )}

      {/* Main content */}
      <div className="room-body">
        {/* Video section */}
        <div className="video-section">
          <div className="video-grid">
            <div className="video-tile local-tile">
              <div ref={localVideoRef} className="video-feed">
                {!isCameraOn && (
                  <div className="video-placeholder">
                    <div className="avatar-circle">{user.name?.charAt(0).toUpperCase()}</div>
                    <span>{user.name}</span>
                    {isMuted && <span className="muted-badge"><FiMicOff /> Muted</span>}
                  </div>
                )}
              </div>
              <div className="tile-label">You {isTeacher ? '(Teacher)' : ''}</div>
            </div>
            <div ref={remoteContainerRef} className="remote-videos-grid" />
          </div>

          {/* AV Controls */}
          <div className="av-controls">
            <button
              className={`av-btn ${isMuted ? 'av-btn--off' : ''}`}
              onClick={toggleMute}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <FiMicOff /> : <FiMic />}
              <span>{isMuted ? 'Unmute' : 'Mute'}</span>
            </button>

            <button
              className={`av-btn ${!isCameraOn ? 'av-btn--off' : ''}`}
              onClick={toggleCamera}
              title={isCameraOn ? 'Stop Camera' : 'Start Camera'}
            >
              {isCameraOn ? <FiVideo /> : <FiVideoOff />}
              <span>{isCameraOn ? 'Stop Cam' : 'Start Cam'}</span>
            </button>

            {isTeacher && currentPhase === 'teaching' && (
              <button
                className={`av-btn ${isRecording ? 'av-btn--recording' : ''}`}
                onClick={isRecording ? stopRecordingAndSave : startRecording}
                disabled={isSavingLecture}
              >
                <FiCircle />
                <span>
                  {isSavingLecture
                    ? 'Saving...'
                    : isRecording
                    ? `Stop (${formatTime(recordingSeconds)})`
                    : 'Record'}
                </span>
              </button>
            )}

            <button className="av-btn av-btn--leave" onClick={handleLeave} title="Leave room">
              <FiPhoneOff />
              <span>Leave</span>
            </button>
          </div>
        </div>

        {/* Side panel */}
        <div className="side-panel">
          {currentPhase === 'teaching' && (
            <div className="transcript-panel">
              <div className="panel-header">
                <FiMessageSquare />
                <h3>Lecture Transcript</h3>
                {isRecording && <span className="recording-dot" />}
              </div>
              <textarea
                className="transcript-textarea"
                value={transcript}
                onChange={(e) => {
                  const val = e.target.value;
                  setTranscript(val);
                  // Broadcast to all students in real time
                  socketRef.current?.emit('transcriptUpdate', { roomId, transcript: val });
                }}
                placeholder={
                  isTeacher
                    ? 'Type your lecture here. Students see it live. AI extracts subtopics when you stop recording.'
                    : 'Lecture transcript will appear here as the teacher types...'
                }
                readOnly={!isTeacher}
              />
              {subtopics.length > 0 && (
                <div className="subtopics-preview">
                  <strong>AI Subtopics:</strong>
                  <div className="subtopic-chips">
                    {subtopics.map((s, i) => (
                      <span key={i} className="subtopic-chip">{s}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {currentPhase === 'qa' && (
            <QASession
              roomId={roomId}
              subtopics={subtopics}
              user={user}
              socket={socketRef.current}
              isTeacher={isTeacher}
            />
          )}

          {currentPhase === 'flashcards' && currentLectureId && (
            <FlashcardPractice
              lectureId={currentLectureId}
              roomId={roomId}
              user={user}
              socket={socketRef.current}
              isTeacher={isTeacher}
            />
          )}

          {currentPhase === 'flashcards' && !currentLectureId && (
            <div className="empty-panel">
              <FiLayers size={48} />
              <p>No lecture saved yet. Record and stop the lecture first to generate flashcards.</p>
            </div>
          )}
        </div>
      </div>

      {/* Participants bar */}
      <div className="participants-panel">
        <h4><FiUsers /> Participants ({participants.length})</h4>
        <ul className="participants-list">
          {participants.map((p) => (
            <li key={p.userId} className="participant-item">
              <div className="participant-avatar">
                {(p.name || 'U').charAt(0).toUpperCase()}
              </div>
              <span className="participant-name">{p.name}</span>
              {p.isTeacher && <span className="teacher-badge">Teacher</span>}
              {p.isMuted
                ? <FiMicOff className="mute-icon muted" />
                : <FiMic className="mute-icon active" />
              }
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default StudyRoom;
