# SafeSphere AI

## AI-Powered Industrial Safety Intelligence for Zero-Harm Operations

SafeSphere AI is a real-time Industrial Safety Command Center that fuses weak signals from multiple independent systems (IoT sensors, permits, maintenance, worker locations) to predict compound industrial risks before accidents occur.

**Key Innovation:** Single sensors detect hazards. SafeSphere AI detects situations.

---

## Problem

Industrial facilities have IoT sensors, SCADA systems, permit-to-work systems, CCTV, maintenance records, worker locations, and shift logs. These systems work independently. A gas sensor may show an elevated but non-critical reading, a worker may have a valid hot-work permit, and maintenance may be happening nearby — individually none trigger an alarm, but combined they indicate serious explosion/fire risk.

## Solution

SafeSphere AI continuously correlates signals from all these systems using a deterministic Compound Risk Engine with weighted risk factors. It predicts compound risks, explains why they exist, and recommends or triggers preventive actions.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite 6, Tailwind CSS 3, Recharts, Leaflet/React-Leaflet, Socket.IO Client, Lucide React |
| Backend | Node.js, Express.js, Socket.IO, Mongoose 8, JWT, bcrypt |
| AI | Gemini API (provider-abstracted, with automatic fallback) |
| Database | MongoDB with Mongoose ODM |
| Real-time | Socket.IO with event-driven architecture |

---

## Features

### Core Features
- **Safety Command Center** — Real-time plant-wide safety overview with live event stream
- **Live Plant Digital Twin** — Interactive Leaflet-based plant map with dynamic zone coloring (Green/Yellow/Orange/Red)
- **Compound Risk Engine** — Deterministic multi-factor risk prediction with weighted scoring
- **IoT/SCADA Simulator** — Realistic sensor data generation with 7-phase demo scenario
- **Permit Intelligence** — AI-powered permit-to-work evaluation with automatic suspension
- **AI Safety Copilot** — RAG-powered Q&A from safety documents with source citations
- **Emergency Response** — Automated emergency orchestration with worker evacuation
- **What-If Simulator** — Projected outcomes with/without AI intervention
- **Incident Intelligence** — Historical analysis and near-miss tracking
- **Compliance Module** — Automated compliance checks against safety policies
- **Report Generation** — Professional incident/prevention reports with download
- **Impact & Metrics** — Value demonstration with detection comparison analytics

### Technical Features
- Real-time Socket.IO updates for all sensor data and risk events
- Role-based access control (Safety Officer, Plant Manager, Control Room, Worker)
- JWT authentication with demo login mode
- Provider-abstracted AI service (Gemini API with fallback)
- Deterministic risk engine designed for future ML model integration
- Complete audit trail for all predictions and emergency actions
- Responsive dark-theme UI optimized for command center operations

---

## Installation

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)

### Quick Start

```bash
# Clone the repository
git clone <repo-url>
cd safesphere-ai

# Install all dependencies (server + client + root)
npm run install:all

# Configure environment
cp server/.env.example server/.env
# Edit server/.env with your MongoDB URI and optionally your Gemini API key

# Seed the database
npm run seed

# Start both frontend and backend (recommended)
npm run dev
```

The frontend will be available at `http://localhost:3000` and the backend at `http://localhost:5000`.

**Important:** The backend MUST be running on port 5000 before the frontend can authenticate. The Vite dev server proxies `/api` and `/socket.io` requests to `http://localhost:5000`. If the backend is not running, you will see `ECONNRESET` / `ECONNREFUSED` errors.

### Running Separately

If you need to start them independently (in separate terminals):

```bash
# Terminal 1 — Backend (must start first)
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm run dev
```

### Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| `ECONNRESET` on `/api/auth/demo-login` | Backend not running | Start backend: `cd server && npm run dev` |
| `ECONNREFUSED` WebSocket errors | Backend not running or wrong port | Verify port 5000: `netstat -an \| findstr 5000` |
| `EADDRINUSE: address already in use :::5000` | Another process using port 5000 | Kill it: `npx kill-port 5000` or restart terminal |
| `MongoDB connection error` | MongoDB not accessible | Check `MONGODB_URI` in `server/.env` |
| `JWT verification fails` | Token expired or wrong secret | Re-login to get fresh token |
| Blank page after login | Frontend started before backend | Restart frontend after backend is up |

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 5000 |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/safesphere` |
| `JWT_SECRET` | JWT signing secret | (must be set) |
| `GEMINI_API_KEY` | Google Gemini API key (optional) | (empty — fallback mode) |
| `CORS_ORIGIN` | Frontend URL for CORS | `http://localhost:3000` |
| `NODE_ENV` | Environment | development |

---

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Safety Officer | safety@safesphere.ai | demo123 |
| Plant Manager | manager@safesphere.ai | demo123 |
| Control Room | control@safesphere.ai | demo123 |
| Worker | worker@safesphere.ai | demo123 |

Or use the **Demo Login** button on the login page for instant access.

---

## Demo Scenario Walkthrough

### 3-Minute Demo Script

1. **Login** — Use Demo Login as Safety Officer
2. **Command Center** — Show the real-time safety overview (30 seconds)
3. **IoT Simulator** — Click "Run Demo Scenario" (1 minute)
   - Watch the 7-phase sequence unfold:
     - Normal operation → Worker enters Zone A → Hot-work permit active
     - Methane levels gradually rise → Maintenance starts nearby
     - Compound Risk Engine detects dangerous combination
     - Zone A turns RED → Permit automatically suspended
     - Emergency response activated → Workers evacuated
4. **Live Plant Map** — Show Zone A turning red with affected workers (30 seconds)
5. **What-If Simulator** — Compare outcomes with/without intervention (30 seconds)
6. **Impact & Metrics** — Show detection improvement: T+25min → T+8min (30 seconds)

---

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed architecture documentation.

See [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) for a detailed hackathon presentation script.

---

## Project Structure

```
safesphere-ai/
├── client/                    # React frontend
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   │   └── layout/        # AppLayout, Sidebar, TopBar
│   │   ├── pages/             # 13 page components
│   │   ├── context/           # AuthContext, SocketContext
│   │   ├── services/          # API and Socket services
│   │   └── utils/             # Utility functions
│   └── ...
├── server/                    # Express backend
│   ├── config/                # Configuration (db.js, index.js)
│   ├── controllers/           # Route handlers (auth, data, documents)
│   ├── middleware/             # Auth, error handling
│   ├── models/                # 14 Mongoose schemas
│   ├── routes/                # API routes (auth, data, documents)
│   ├── services/              # Business logic
│   │   ├── riskEngine.js      # Compound Risk Engine (6 rules)
│   │   ├── simulator.js       # IoT Sensor Simulator (9 sensor types)
│   │   ├── aiService.js       # LLM Provider Abstraction (Gemini + fallback)
│   │   ├── emergencyOrchestrator.js
│   │   └── ragService.js      # RAG for Safety Docs
│   ├── socket/                # Socket.IO event handlers
│   └── data/                  # Seed data
├── docs/                      # Documentation
│   ├── ARCHITECTURE.md
│   └── DEMO_SCRIPT.md
└── package.json               # Root package.json (concurrently)
```

---

## Database Models

14 Mongoose schemas with proper indexing:
- User, Zone, Sensor, SensorReading, Worker, WorkPermit
- Equipment, MaintenanceRecord, RiskPrediction, Alert
- Incident, EmergencyAction, SafetyDocument, AuditLog

---

## Socket.IO Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `sensor:update` | Server → Client | Real-time sensor readings |
| `risk:detected` | Server → Client | New risk prediction |
| `risk:update` | Server → Client | Zone risk level change |
| `alert:critical` | Server → Client | Critical/emergency alert |
| `demo:step` | Server → Client | Demo scenario progress |
| `demo:complete` | Server → Client | Demo scenario finished |
| `permit:activated` | Server → Client | Permit activated |
| `permit:flagged` | Server → Client | Permit suspended |
| `worker:location` | Server → Client | Worker status change |
| `emergency:activated` | Server → Client | Emergency response initiated |
| `zone:evacuate` | Server → Client | Evacuation order |

---

## License

Prototype — Built for hackathon demonstration purposes.
