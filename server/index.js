import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import config from './config/index.js';
import connectDB from './config/db.js';
import authRoutes from './routes/auth.js';
import dataRoutes from './routes/data.js';
import documentRoutes from './routes/documents.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { setupSocketHandlers } from './socket/handlers.js';
import CompoundRiskEngine from './services/riskEngine.js';
import IoTSimulator from './services/simulator.js';
import AIService from './services/aiService.js';
import EmergencyOrchestrator from './services/emergencyOrchestrator.js';
import RAGService from './services/ragService.js';
import { Zone } from './models/index.js';

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: { origin: config.corsOrigin, methods: ['GET', 'POST', 'PUT', 'DELETE'], credentials: true },
  transports: ['polling', 'websocket'],
});

app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/data', dataRoutes);
app.use('/api/documents', documentRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), service: 'SafeSphere AI', port: config.port });
});

app.use(notFound);
app.use(errorHandler);

const riskEngine = new CompoundRiskEngine(io);
const simulator = new IoTSimulator(io);
const aiService = new AIService();
const emergencyOrchestrator = new EmergencyOrchestrator(io);
const ragService = new RAGService(aiService);

setupSocketHandlers(io, riskEngine, simulator, emergencyOrchestrator, aiService, ragService);

const startEvaluationLoop = () => {
  setInterval(async () => {
    try {
      const zones = await Zone.find({ isActive: true });
      for (const zone of zones) {
        const result = await riskEngine.evaluateZone(zone._id);
        if (result && result.riskLevel !== 'safe' && result.prediction) {
          if (result.riskLevel === 'critical' && result.score >= 75) {
            await emergencyOrchestrator.activateEmergency(result.prediction);
          }
        }
      }
    } catch (error) {
      console.error('[EvalLoop] Error:', error.message);
    }
  }, 5000);
};

process.on('uncaughtException', (err) => {
  console.error('[FATAL] Uncaught Exception:', err.message);
});
process.on('unhandledRejection', (reason) => {
  console.error('[FATAL] Unhandled Rejection:', reason?.message || reason);
});

const start = async () => {
  console.log('[SafeSphere] Starting server...');
  await connectDB();
  console.log('[SafeSphere] MongoDB connected successfully');

  await simulator.start('normal', 3000);
  console.log('[Simulator] IoT Simulator initialized');

  startEvaluationLoop();
  console.log('[EvalLoop] Risk evaluation loop started');

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);
  });

  server.listen(config.port, () => {
    console.log(`SafeSphere API running on port ${config.port}`);
    console.log(`Socket.IO server initialized on port ${config.port}`);
    console.log(`CORS origin: ${config.corsOrigin}`);
    console.log('[SafeSphere] Server ready');
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[FATAL] Port ${config.port} is already in use. Kill the existing process or change PORT in .env`);
      process.exit(1);
    }
    console.error('[FATAL] Server error:', err.message);
  });
};

start().catch((err) => {
  console.error('[FATAL] Failed to start server:', err.message);
  process.exit(1);
});
