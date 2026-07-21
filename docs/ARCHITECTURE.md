# SafeSphere AI — Architecture

## Overview

SafeSphere AI is an AI-powered industrial safety intelligence platform that fuses signals from multiple independent systems (IoT sensors, permits, maintenance, worker locations) to predict compound industrial risks before accidents occur.

## Key Innovation

**Single sensors detect hazards. SafeSphere AI detects situations.**

Traditional safety systems trigger alarms when individual readings exceed thresholds. SafeSphere AI correlates multiple weak signals to predict compound risks that no single system would detect.

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                    Frontend (React 19 + Vite 6)                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │ Command  │ │ Plant    │ │   AI     │ │  What-If │ │  Impact  │ │
│  │ Center   │ │   Map    │ │ Copilot  │ │ Simulator│ │ & Metrics│ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │   Risk   │ │  Permit  │ │   IoT    │ │Emergency │ │ Incident │ │
│  │Intellect │ │  Mgmt    │ │Simulator │ │ Response │ │Intellect │ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
│                        Socket.IO Client                              │
└────────────────────────────┬────────────────────────────────────────┘
                             │ WebSocket + REST API
┌────────────────────────────┴────────────────────────────────────────┐
│                   Backend (Express + Socket.IO)                      │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                Compound Risk Engine (6 rules)                 │  │
│  │  Rules Engine → Weighted Scoring → Prediction → Alerts       │  │
│  └──────────────────────────────────────────────────────────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │   IoT    │ │ Emergency│ │   AI     │ │   RAG    │ │ Document │ │
│  │Simulator │ │Orchestr. │ │ Service  │ │ Service  │ │ Upload   │ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
│                        MongoDB (14 schemas)                          │
└─────────────────────────────────────────────────────────────────────┘
```

## Tech Stack

- **Frontend**: React 19, Vite 6, Tailwind CSS 3, Socket.IO Client, Leaflet/React-Leaflet, Recharts, Lucide Icons
- **Backend**: Node.js, Express.js, Socket.IO, Mongoose 8, JWT, bcrypt
- **AI**: Gemini API (with provider abstraction for automatic fallback)
- **Database**: MongoDB with indexed Mongoose schemas
- **Real-time**: Socket.IO for bidirectional event-driven communication

## Data Flow

```
IoT Simulator → Socket.IO → Backend
                              ↓
                    Compound Risk Engine (every 5s)
                              ↓
                    Risk Prediction Created
                              ↓
              ┌───────────────┼───────────────┐
              ↓               ↓               ↓
        Zone Updated    Alert Emitted    Emergency Check
              ↓               ↓               ↓
        Frontend Map    Frontend Alerts   Emergency Orchestrator
        (real-time)     (real-time)       (permits, workers)
```

1. **IoT Simulator** generates realistic sensor readings (9 sensor types, 3 modes + demo)
2. **Socket.IO** streams sensor data to backend and frontend simultaneously
3. **Compound Risk Engine** evaluates all zones every 5 seconds using 6 weighted risk rules
4. When compound risk is detected:
   - Risk prediction is stored with contributing factors
   - Zone status is updated (risk level + score)
   - Real-time alert is pushed to all connected clients
   - If critical (score ≥ 75%): **Emergency Orchestrator** activates
5. **Emergency Orchestrator**:
   - Creates EmergencyAction record
   - Suspends dangerous permits
   - Sets workers to evacuating status
   - Sends notifications to safety personnel
   - Creates incident record for audit
6. **AI Service** provides natural language explanations and recommendations
7. **Frontend** displays real-time updates on all 13 pages

## Risk Engine Rules

The Compound Risk Engine uses 6 deterministic rules with weighted factors:

| Rule | Type | Conditions | Weight Factors |
|------|------|------------|----------------|
| 1 | Explosion Risk | Gas detection + hot work + maintenance + workers | Gas ratio (35%), hot work (25%), maintenance (15%), workers (15%) |
| 2 | Fire Risk | High temp + maintenance + smoke | Temperature (35%), maintenance (20%), smoke (15%), workers (10%) |
| 3 | Toxic Exposure | H2S above warning + workers | H2S ratio (45%), workers (20%) |
| 4 | Oxygen Deficiency | O2 below safe levels + workers | O2 deficit (50%), workers (15%) |
| 5 | Pressure Anomaly | Pressure outside range + maintenance | Pressure deviation (35%), maintenance (15%) |
| 6 | Confined Space | Confined permit + atmospheric issues | Permit (25%), O2 level (30%) |

Each rule produces a composite score (0-100) with contributing factors for full explainability.

Risk levels:
- **SAFE**: 0-34%
- **MODERATE**: 35-59%
- **HIGH**: 60-79%
- **CRITICAL**: 80-100% (triggers emergency response)

## Design Principles

1. **Deterministic core, AI-augmented**: Risk scoring is rule-based and explainable; AI adds natural language
2. **Real-time first**: Socket.IO for all dynamic data; no unnecessary polling
3. **Simulation-ready**: Full IoT simulator for demo without hardware
4. **Provider-abstracted AI**: Swap Gemini for any LLM without code changes
5. **Auditability**: Every prediction, action, and decision is logged with timestamps
6. **Extensible**: Architecture designed for future ML model integration

## Database Schema

14 Mongoose models with proper indexing and relationships:
- User, Zone, Sensor, SensorReading, Worker, WorkPermit
- Equipment, MaintenanceRecord, RiskPrediction, Alert
- Incident, EmergencyAction, SafetyDocument, AuditLog

## Socket.IO Events

Event-driven architecture with 11 real-time event types:
- Sensor updates, risk detection, zone status changes
- Emergency alerts, evacuation orders
- Demo scenario progress, worker location changes
- Permit activation/suspension, maintenance events
