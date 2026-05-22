# Study Together

A peer-to-peer study platform where students teach each other in live rooms. One student presents a lecture, the rest listen. When the lecture ends, AI extracts the key subtopics, students ask questions in a structured Q&A, and then everyone practices with AI-generated flashcards.

---

## Features

| Feature | Details |
|---------|---------|
| **Live Study Rooms** | Audio/video via Agora RTC. Create or join rooms by topic. |
| **Teaching Phase** | Teacher speaks — transcript appears live for all students via Web Speech API + Socket.IO. Students are muted. |
| **AI Subtopic Extraction** | When the lecture ends, Cohere AI reads the transcript and extracts 5–7 key subtopics automatically. |
| **Q&A Session** | Students ask questions tagged to subtopics. Anyone can answer. Upvoting surfaces the best questions. Real-time via sockets. |
| **AI Flashcards** | Cohere generates 10–15 flashcards from the lecture transcript. Students flip cards and mark correct/incorrect. |
| **Mastery Tracking** | Each flashcard tracks attempts and correct answers per user. Status: new → learning → mastered. |
| **Dashboard** | Personal stats — rooms joined, lectures given, flashcards reviewed, mastery progress bars. |
| **Persistent Rooms** | Rooms survive page refreshes. Only end when the teacher clicks Leave. |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router 6, Socket.IO Client, Agora RTC SDK |
| Backend | Node.js, Express, Socket.IO |
| Database | MongoDB Atlas + Mongoose |
| AI | Cohere (`command-a-03-2025`) |
| Real-time AV | Agora RTC |
| Auth | JWT + bcrypt |
| Speech-to-Text | Web Speech API (browser built-in, Chrome/Edge only) |

---

## Project Structure

```
study-together/
├── backend/
│   ├── controllers/        # Auth, Room, Lecture, Q&A, Flashcard, Token
│   ├── middleware/         # JWT auth
│   ├── models/             # User, Room, Lecture, Question, Flashcard, UserProgress
│   ├── routes/             # Express routers
│   ├── utils/              # Socket.IO event handler
│   ├── .env.example
│   └── server.js
└── frontend/
    ├── public/
    └── src/
        ├── components/     # StudyRoom, QASession, FlashcardPractice, Navbar
        ├── pages/          # Home, Login, Register, Rooms, Room, Dashboard
        ├── styles/         # Per-component CSS
        └── utils/          # Axios API client, Socket.IO client
```

---

## Setup

### 1. Clone and install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure environment variables

**`backend/.env`** — copy from `backend/.env.example`:

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/study-together?retryWrites=true&w=majority

JWT_SECRET=<any long random string>
JWT_EXPIRE=7d

COHERE_API_KEY=<your cohere api key>

AGORA_APP_ID=<your agora app id>
AGORA_APP_CERTIFICATE=<your agora app certificate>

CLIENT_URL=http://localhost:3000
```

**`frontend/.env`** — copy from `frontend/.env.example`:

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
REACT_APP_AGORA_APP_ID=<your agora app id>
```

### 3. Get API keys

| Service | Where | Free tier |
|---------|-------|-----------|
| **MongoDB Atlas** | [mongodb.com/atlas](https://www.mongodb.com/atlas) | 512 MB free |
| **Cohere** | [dashboard.cohere.com](https://dashboard.cohere.com) | Free trial credits |
| **Agora** | [console.agora.io](https://console.agora.io) | 10,000 minutes/month free |

### 4. Generate a JWT secret

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 5. Run

```bash
# Terminal 1 — backend
cd backend
npm run dev

# Terminal 2 — frontend
cd frontend
npm start
```

App runs at **http://localhost:3000**. You should see `MongoDB Connected` in the backend terminal.

---

## How a Session Works

```
1. Teacher creates a room  →  sets topic
2. Students join           →  all muted by default
3. Teaching phase          →  teacher speaks, transcript appears live
                              (Web Speech API → Socket.IO → all students)
4. Teacher stops recording →  Cohere extracts 5–7 subtopics from transcript
5. Teacher switches to Q&A →  students can now speak
                              questions tagged to subtopics
                              peers answer + upvote in real time
6. Teacher switches to     →  Cohere generates 10–15 flashcards
   Flashcards                 students flip cards, mark correct/incorrect
                              mastery tracked per user
```

---

## API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | — | Register |
| POST | `/api/auth/login` | — | Login |
| GET | `/api/auth/profile` | ✓ | Get profile |
| PUT | `/api/auth/profile` | ✓ | Update profile |
| POST | `/api/rooms` | ✓ | Create room |
| GET | `/api/rooms` | — | List active rooms |
| GET | `/api/rooms/:id` | — | Get room by ID |
| POST | `/api/rooms/:id/join` | ✓ | Join room |
| POST | `/api/rooms/:id/leave` | ✓ | Leave room |
| PUT | `/api/rooms/:id/phase` | ✓ | Change session phase |
| POST | `/api/lectures` | ✓ | Save lecture + AI subtopics |
| GET | `/api/lectures/room/:roomId` | — | Get lectures for room |
| GET | `/api/qa/:roomId` | — | Get questions |
| POST | `/api/qa` | ✓ | Ask question |
| PUT | `/api/qa/:id/answer` | ✓ | Answer question |
| PUT | `/api/qa/:id/upvote` | ✓ | Upvote question |
| POST | `/api/flashcards/generate` | ✓ | Generate flashcards with AI |
| GET | `/api/flashcards` | — | Get flashcards |
| POST | `/api/flashcards/progress` | ✓ | Update card progress |
| POST | `/api/token/generate` | ✓ | Generate Agora RTC token |

---

## Socket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `joinRoom` | client → server | Join a room's socket channel |
| `leaveRoom` | client → server | Leave a room's socket channel |
| `phaseChange` | client → server | Change session phase |
| `muteAll` | client → server | Mute all except teacher |
| `toggleMute` | client → server | Toggle individual mute |
| `transcriptUpdate` | client → server | Live transcript keystroke sync |
| `questionAsked` | client → server | Broadcast new question |
| `questionAnswered` | client → server | Broadcast answered question |
| `flashcardsReady` | client → server | Notify flashcards generated |
| `userJoined` | server → client | Someone joined |
| `userLeft` | server → client | Someone left |
| `phaseChanged` | server → client | Phase changed notification |
| `muteStatusChanged` | server → client | Individual mute update |
| `transcriptUpdated` | server → client | Live transcript update |
| `newQuestion` | server → client | New question posted |
| `questionUpdated` | server → client | Question answered/upvoted |
| `participantsUpdated` | server → client | Participants list refresh |

---

## Known Limitations

### 🌐 Network — Local only
The app runs on `localhost`. Sharing with people on the **same WiFi** works by using your local IP (`192.168.x.x:3000`). Sharing over the **internet** requires either:
- A paid [ngrok](https://ngrok.com) account (free tier only allows 1 tunnel, but both frontend port 3000 and backend port 5000 need to be tunnelled simultaneously)
- Deploying to a hosting service (see Deployment section below)

### 🎤 Speech-to-Text — Chrome/Edge only
The live transcript feature uses the browser's built-in **Web Speech API**, which is only supported in **Chrome and Edge**. Firefox and Safari do not support it. On unsupported browsers, the transcript textarea falls back to manual typing.

### 🔑 Agora — Token expiry
Agora RTC tokens expire after **1 hour**. If a session runs longer than that, participants will be disconnected from audio/video. The fix is to implement token refresh logic, which is not currently implemented.

### 🤖 AI — Cohere rate limits
The free Cohere trial has rate limits. If multiple rooms generate subtopics or flashcards simultaneously, some requests may fail. The app handles this gracefully by returning empty arrays, but the teacher will need to retry.

### 👥 Participants list — Stale on disconnect
If a student closes the tab without clicking Leave, they remain in the participants list until the next page load. There is no heartbeat/timeout to auto-remove disconnected users.

### 💾 No persistent sessions
Room data (transcript, subtopics, flashcards) is stored in MongoDB and survives refreshes, but rooms expire after **24 hours** via a MongoDB TTL index. There is no way to resume a session after it expires.

### 📱 Mobile
The UI is responsive but Agora RTC and the Web Speech API have limited support on mobile browsers. Desktop Chrome/Edge is the recommended environment.

---

## Deployment (to make it publicly accessible)

### Frontend → Vercel
```bash
cd frontend
npm run build
# Push to GitHub, connect repo to vercel.com
```
Set environment variables in Vercel dashboard.

### Backend → Render
1. Push to GitHub
2. Create a new **Web Service** on [render.com](https://render.com)
3. Set build command: `npm install`
4. Set start command: `node server.js`
5. Add all environment variables from `backend/.env`
6. Update `REACT_APP_API_URL` and `REACT_APP_SOCKET_URL` in frontend to point to your Render URL

Once deployed, update `CLIENT_URL` in the backend env to your Vercel frontend URL.
