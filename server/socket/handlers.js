import { Zone, Sensor, Worker, WorkPermit, Equipment, MaintenanceRecord, RiskPrediction, Alert, Incident, User } from '../models/index.js';

export const setupSocketHandlers = (io, riskEngine, simulator, emergencyOrchestrator, aiService, ragService) => {
  io.on('connection', (socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    socket.on('join:zone', (zoneCode) => {
      socket.join(`zone:${zoneCode}`);
    });

    socket.on('leave:zone', (zoneCode) => {
      socket.leave(`zone:${zoneCode}`);
    });

    socket.on('risk:evaluate', async (data) => {
      try {
        const result = await riskEngine.evaluateZone(data.zoneId);
        socket.emit('risk:result', result);
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('simulator:start', (data) => {
      simulator.start(data?.mode || 'normal', data?.interval || 2000);
      socket.emit('simulator:status', { running: true, mode: data?.mode || 'normal' });
    });

    socket.on('simulator:stop', () => {
      simulator.stop();
      socket.emit('simulator:status', { running: false });
    });

    socket.on('simulator:mode', (data) => {
      simulator.setMode(data.mode);
      socket.emit('simulator:status', { mode: data.mode });
    });

    socket.on('demo:start', async () => {
      const result = await simulator.runDemo(io);
      socket.emit('demo:status', result);
    });

    socket.on('ai:explain', async (data) => {
      try {
        const explanation = await aiService.explainRisk(data.prediction);
        socket.emit('ai:explanation', { predictionId: data.prediction.id, explanation });
      } catch (error) {
        socket.emit('error', { message: 'AI explanation unavailable' });
      }
    });

    socket.on('ai:ask', async (data) => {
      try {
        const question = data.question || '';
        const questionLower = question.toLowerCase();

        const [zones, sensors, workers, permits, maintenance, predictions, alerts] = await Promise.all([
          Zone.find({ isActive: true }),
          Sensor.find({ status: { $in: ['online', 'alarm'] } }),
          Worker.find({ isActive: true }),
          WorkPermit.find({ status: { $in: ['active', 'approved'] } }),
          MaintenanceRecord.find({ isActive: true, status: { $in: ['planned', 'in_progress'] } }),
          RiskPrediction.find({ isActive: true }).sort({ detectedAt: -1 }).limit(10),
          Alert.find({ isActive: true }).sort({ createdAt: -1 }).limit(10),
        ]);

        const zoneMap = {};
        zones.forEach(z => { zoneMap[z._id.toString()] = z; });

        const criticalZones = zones.filter(z => z.currentRiskLevel === 'critical');
        const highZones = zones.filter(z => z.currentRiskLevel === 'high');
        const workersAtRisk = workers.filter(w => w.status === 'at_risk' || w.status === 'evacuating');

        const plantContextObj = {
          zones: zones.map(z => ({
            _id: z._id,
            code: z.code,
            name: z.name,
            type: z.type,
            hazardClass: z.hazardClass,
            currentRiskLevel: z.currentRiskLevel,
            currentRiskScore: z.currentRiskScore,
          })),
          sensors: sensors.map(s => ({
            _id: s._id,
            name: s.name,
            type: s.type,
            currentValue: s.currentValue,
            unit: s.unit,
            warningThreshold: s.warningThreshold,
            criticalThreshold: s.criticalThreshold,
            status: s.status,
            zoneCode: zoneMap[s.zone?.toString()]?.code || 'Unknown',
          })),
          workers: workers.map(w => ({
            _id: w._id,
            name: w.name,
            employeeId: w.employeeId,
            role: w.role,
            status: w.status,
            zoneCode: zoneMap[w.zone?.toString()]?.code || 'Unknown',
          })),
          permits: permits.map(p => ({
            _id: p._id,
            permitNumber: p.permitNumber,
            type: p.type,
            title: p.title,
            status: p.status,
            zoneCode: zoneMap[p.zone?.toString()]?.code || 'Unknown',
          })),
          maintenance: maintenance.map(m => ({
            _id: m._id,
            equipmentCode: m.equipmentCode,
            type: m.type,
            status: m.status,
            zoneCode: zoneMap[m.zone?.toString()]?.code || 'Unknown',
          })),
          predictions: predictions.map(p => ({
            _id: p._id,
            riskType: p.riskType,
            severity: p.severity,
            riskScore: p.riskScore,
            zoneCode: p.zoneCode,
            explanation: p.explanation,
          })),
          alerts: alerts.map(a => ({
            severity: a.severity,
            title: a.title,
            message: a.message,
          })),
        };

        const plantContext = `
CURRENT PLANT STATE:
Zones: ${zones.map(z => `${z.code} (${z.name}): ${z.currentRiskLevel} risk, ${z.currentRiskScore}% score, type: ${z.type}, hazard: ${z.hazardClass}`).join('\n')}
Sensors: ${sensors.map(s => `${s.name} (${s.type}) in ${zoneMap[s.zone?.toString()]?.code || 'unknown'}: ${s.currentValue} ${s.unit}, status: ${s.status}, warning: ${s.warningThreshold}, critical: ${s.criticalThreshold}`).join('\n')}
Active Workers: ${workers.map(w => `${w.name} (${w.employeeId}) in ${zoneMap[w.zone?.toString()]?.code || 'unknown'}: ${w.status}, role: ${w.role}`).join('\n')}
Active Permits: ${permits.map(p => `${p.permitNumber}: ${p.type} - ${p.title} in ${zoneMap[p.zone?.toString()]?.code || 'unknown'}, status: ${p.status}`).join('\n')}
Active Maintenance: ${maintenance.map(m => `${m.equipmentCode}: ${m.type} in ${zoneMap[m.zone?.toString()]?.code || 'unknown'}, status: ${m.status}`).join('\n')}
Recent Risk Predictions: ${predictions.map(p => `${p.riskType} in ${p.zoneCode}: ${p.severity} (${p.riskScore}%) - ${p.explanation?.substring(0, 100) || 'no explanation'}`).join('\n')}
Active Alerts: ${alerts.map(a => `${a.severity}: ${a.title} - ${a.message}`).join('\n')}
Critical Zones: ${criticalZones.map(z => `${z.code} at ${z.currentRiskScore}%`).join(', ') || 'None'}
High Risk Zones: ${highZones.map(z => `${z.code} at ${z.currentRiskScore}%`).join(', ') || 'None'}
Workers at Risk: ${workersAtRisk.map(w => `${w.name} in ${zoneMap[w.zone?.toString()]?.code || 'unknown'}`).join(', ') || 'None'}
`;

        let ragResult = null;
        try {
          ragResult = await ragService.query(question);
        } catch (ragError) {
          // RAG search failed, continue without document context
        }

        const isPlantQuestion = questionLower.includes('zone') || questionLower.includes('sensor') ||
          questionLower.includes('worker') || questionLower.includes('permit') || questionLower.includes('risk') ||
          questionLower.includes('alert') || questionLower.includes('maintenance') || questionLower.includes('plant') ||
          questionLower.includes('current') || questionLower.includes('now') || questionLower.includes('active') ||
          questionLower.includes('critical') || questionLower.includes('danger') || questionLower.includes('safe') ||
          questionLower.includes('emergency') || questionLower.includes('methane') || questionLower.includes('gas') ||
          questionLower.includes('hot work') || questionLower.includes('evacuate');

        let answer;
        const sources = ragResult?.sources || [];
        let aiProvider = 'fallback';

        if (aiService.isGeminiAvailable()) {
          let prompt;
          if (isPlantQuestion) {
            prompt = `You are SafeSphere AI, an expert industrial safety officer. You have access to the current real-time state of the plant. Use this data to answer the user's question accurately and specifically.

${plantContext}

${ragResult?.sources?.length > 0 ? `\nRelevant safety documents:\n${ragResult.sources.map(s => `[${s.title}]: ${s.excerpt}`).join('\n\n')}` : ''}

Question: ${question}

Provide a specific, actionable answer based on the actual plant data above. Include:
1. Current status relevant to the question
2. Specific contributing factors with data values
3. Risk assessment with scores
4. Recommended actions
5. If relevant, reference any applicable safety documents

Do NOT fabricate data. Use only the information provided above. If the question cannot be answered from available data, say so clearly.`;
          } else {
            prompt = `You are SafeSphere AI, an expert industrial safety officer. Answer the following safety question.

${ragResult?.sources?.length > 0 ? `\nRelevant safety documents:\n${ragResult.sources.map(s => `[${s.title}]: ${s.excerpt}`).join('\n\n')}` : ''}

Question: ${question}

Provide a clear, actionable answer. If the question cannot be answered from available documents, clearly state that. Do not fabricate regulations or procedures.`;
          }

          answer = await aiService.callGemini(prompt);
          if (answer) aiProvider = 'gemini';
        }

        if (!answer) {
          if (isPlantQuestion) {
            answer = aiService.contextualFallbackAnswer(question, plantContextObj, sources);
          }
          if (!answer) {
            answer = aiService.fallbackAnswer(question, sources);
          }
        }

        socket.emit('ai:answer', {
          answer,
          sources,
          contextUsed: isPlantQuestion,
          provider: aiProvider,
        });
      } catch (error) {
        console.error('[Socket] AI ask error:', error.message);
        let fallbackAnswer = '';
        try {
          fallbackAnswer = aiService.fallbackAnswer(data?.question || '', []);
        } catch (fbErr) {
          fallbackAnswer = 'Unable to generate a response at this time. Please try again.';
        }
        socket.emit('ai:answer', {
          answer: fallbackAnswer,
          sources: [],
          contextUsed: false,
          provider: 'fallback',
          error: true,
        });
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Client disconnected: ${socket.id}`);
    });
  });
};
