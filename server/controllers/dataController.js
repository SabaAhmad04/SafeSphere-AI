import { Zone, Sensor, Worker, WorkPermit, Equipment, MaintenanceRecord, RiskPrediction, Alert, Incident } from '../models/index.js';

export const getDashboardStats = async (req, res) => {
  try {
    const [zones, sensors, workers, permits, maintenance, activePredictions, alerts, incidents] = await Promise.all([
      Zone.find({ isActive: true }),
      Sensor.find({ status: { $in: ['online', 'alarm'] } }),
      Worker.find({ isActive: true }),
      WorkPermit.find({ status: { $in: ['active', 'approved'] } }),
      MaintenanceRecord.find({ isActive: true, status: { $in: ['planned', 'in_progress'] } }),
      RiskPrediction.find({ isActive: true }).sort({ detectedAt: -1 }).limit(10),
      Alert.find({ isActive: true }).sort({ createdAt: -1 }).limit(20),
      Incident.find().sort({ createdAt: -1 }).limit(10),
    ]);

    const criticalZones = zones.filter(z => z.currentRiskLevel === 'critical').length;
    const highRiskZones = zones.filter(z => z.currentRiskLevel === 'high').length;
    const onlineSensors = sensors.filter(s => s.status === 'online').length;
    const alarmSensors = sensors.filter(s => s.status === 'alarm').length;
    const workersAtRisk = workers.filter(w => w.status === 'at_risk' || w.status === 'evacuating').length;
    const criticalAlerts = alerts.filter(a => a.severity === 'critical' || a.severity === 'emergency').length;

    let overallSafetyScore = 100;
    overallSafetyScore -= criticalZones * 20;
    overallSafetyScore -= highRiskZones * 10;
    overallSafetyScore -= alarmSensors * 3;
    overallSafetyScore -= workersAtRisk * 5;
    overallSafetyScore = Math.max(0, Math.min(100, overallSafetyScore));

    let overallRiskLevel = 'safe';
    if (criticalZones > 0) overallRiskLevel = 'critical';
    else if (highRiskZones > 0) overallRiskLevel = 'high';
    else if (zones.some(z => z.currentRiskLevel === 'moderate')) overallRiskLevel = 'moderate';

    const recentTrend = await RiskPrediction.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d %H:00', date: '$createdAt' } },
          avgScore: { $avg: '$riskScore' },
          count: { $sum: 1 },
          maxScore: { $max: '$riskScore' },
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 24 },
    ]);

    res.json({
      overview: {
        safetyScore: overallSafetyScore,
        riskLevel: overallRiskLevel,
        totalZones: zones.length,
        criticalZones,
        highRiskZones,
        moderateZones: zones.filter(z => z.currentRiskLevel === 'moderate').length,
        safeZones: zones.filter(z => z.currentRiskLevel === 'safe').length,
      },
      alerts: {
        active: alerts.length,
        critical: criticalAlerts,
        recent: alerts.slice(0, 10),
      },
      assets: {
        sensorsOnline: onlineSensors,
        sensorsTotal: sensors.length,
        alarmSensors,
        workersActive: workers.length,
        workersAtRisk,
        permitsActive: permits.length,
        maintenanceActive: maintenance.length,
      },
      recentPredictions: activePredictions,
      recentIncidents: incidents,
      trend: recentTrend,
      zones: zones.map(z => ({
        id: z._id,
        code: z.code,
        name: z.name,
        riskLevel: z.currentRiskLevel,
        riskScore: z.currentRiskScore,
        type: z.type,
        hazardClass: z.hazardClass,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getZones = async (req, res) => {
  try {
    const zones = await Zone.find({ isActive: true });
    res.json(zones);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getZoneDetail = async (req, res) => {
  try {
    const zone = await Zone.findById(req.params.id);
    if (!zone) return res.status(404).json({ error: 'Zone not found' });
    const [sensors, workers, permits, maintenance, equipment, recentPredictions] = await Promise.all([
      Sensor.find({ zone: zone._id }),
      Worker.find({ zone: zone._id, isActive: true }),
      WorkPermit.find({ zone: zone._id, status: { $in: ['active', 'approved'] } }),
      MaintenanceRecord.find({ zone: zone._id, isActive: true }),
      Equipment.find({ zone: zone._id }),
      RiskPrediction.find({ zone: zone._id }).sort({ detectedAt: -1 }).limit(5),
    ]);
    res.json({ zone, sensors, workers, permits, maintenance, equipment, recentPredictions });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getSensors = async (req, res) => {
  try {
    const sensors = await Sensor.find().populate('zone', 'code name');
    res.json(sensors);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getWorkers = async (req, res) => {
  try {
    const workers = await Worker.find().populate('zone', 'code name');
    res.json(workers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getPermits = async (req, res) => {
  try {
    const permits = await WorkPermit.find().populate('zone', 'code name').populate('issuedTo', 'name email').populate('issuedBy', 'name email').sort({ createdAt: -1 });
    res.json(permits);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const createPermit = async (req, res) => {
  try {
    const { type, title, description, zone, issuedTo, validFrom, validUntil, conditions } = req.body;
    const zoneDoc = await Zone.findById(zone);
    if (!zoneDoc) return res.status(404).json({ error: 'Zone not found' });
    const count = await WorkPermit.countDocuments();
    const permitNumber = `PTW-${String(count + 1).padStart(4, '0')}`;
    const permit = await WorkPermit.create({
      permitNumber, type, title, description, zone, zoneCode: zoneDoc.code,
      issuedTo: issuedTo || req.user._id, issuedBy: req.user._id,
      validFrom: validFrom || new Date(), validUntil, conditions,
    });
    res.status(201).json(permit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const evaluatePermit = async (req, res) => {
  try {
    const permit = await WorkPermit.findById(req.params.id).populate('zone');
    if (!permit) return res.status(404).json({ error: 'Permit not found' });
    const zone = await Zone.findById(permit.zone);
    const sensors = await Sensor.find({ zone: permit.zone });
    const activePermits = await WorkPermit.find({ zone: permit.zone, status: { $in: ['active', 'approved'] }, _id: { $ne: permit._id } });
    const maintenance = await MaintenanceRecord.find({ zone: permit.zone, isActive: true });
    const workers = await Worker.find({ zone: permit.zone, isActive: true });
    let riskScore = 0;
    const factors = [];
    const warningSensors = sensors.filter(s => s.currentValue > s.warningThreshold * 0.6);
    if (warningSensors.length > 0) {
      riskScore += warningSensors.length * 10;
      factors.push(`${warningSensors.length} sensor(s) showing elevated readings`);
    }
    if (permit.type === 'hot_work') {
      const gasSensors = sensors.filter(s => ['methane', 'h2s'].includes(s.type) && s.currentValue > s.warningThreshold * 0.5);
      if (gasSensors.length > 0) { riskScore += 30; factors.push('Hot work near detected gas concentrations'); }
    }
    if (activePermits.length > 2) { riskScore += 15; factors.push(`${activePermits.length} concurrent permits in zone`); }
    if (maintenance.length > 0) { riskScore += 10; factors.push(`${maintenance.length} active maintenance operations`); }
    const status = riskScore >= 50 ? 'unsafe' : riskScore >= 25 ? 'review_required' : 'safe';
    permit.safetyCheckResult = { status, factors, explanation: `Risk assessment: ${riskScore}% — ${status.replace(/_/g, ' ').toUpperCase()}` };
    permit.riskAssessment = { score: riskScore, level: riskScore >= 50 ? 'critical' : riskScore >= 25 ? 'high' : 'low', factors: factors.map(f => ({ factor: f, weight: 10 })) };
    await permit.save();
    res.json({ permit, evaluation: permit.safetyCheckResult });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const approvePermit = async (req, res) => {
  try {
    const permit = await WorkPermit.findById(req.params.id);
    if (!permit) return res.status(404).json({ error: 'Permit not found' });
    if (permit.safetyCheckResult?.status === 'unsafe') {
      return res.status(400).json({ error: 'Cannot approve — safety evaluation returned UNSAFE' });
    }
    permit.status = 'active';
    await permit.save();
    res.json(permit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const suspendPermit = async (req, res) => {
  try {
    const permit = await WorkPermit.findById(req.params.id);
    if (!permit) return res.status(404).json({ error: 'Permit not found' });
    permit.status = 'suspended';
    permit.suspendedAt = new Date();
    permit.suspensionReason = req.body.reason || 'Suspended by operator';
    await permit.save();
    res.json(permit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getMaintenance = async (req, res) => {
  try {
    const records = await MaintenanceRecord.find().populate('zone', 'code name').sort({ startDate: -1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getEquipment = async (req, res) => {
  try {
    const equipment = await Equipment.find().populate('zone', 'code name');
    res.json(equipment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getRiskPredictions = async (req, res) => {
  try {
    const predictions = await RiskPrediction.find().populate('zone', 'code name').sort({ detectedAt: -1 }).limit(50);
    res.json(predictions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getIncidents = async (req, res) => {
  try {
    const incidents = await Incident.find().populate('zone', 'code name').sort({ createdAt: -1 }).limit(50);
    res.json(incidents);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getAlerts = async (req, res) => {
  try {
    const alerts = await Alert.find().sort({ createdAt: -1 }).limit(50);
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getMetrics = async (req, res) => {
  try {
    const totalPredictions = await RiskPrediction.countDocuments();
    const criticalPredictions = await RiskPrediction.countDocuments({ severity: 'critical' });
    const highPredictions = await RiskPrediction.countDocuments({ severity: 'high' });
    const moderatePredictions = await RiskPrediction.countDocuments({ severity: 'moderate' });
    const resolvedIncidents = await Incident.countDocuments({ status: { $in: ['resolved', 'closed'] } });
    const preventedIncidents = await Incident.countDocuments({ type: 'ai_detected' });
    const nearMisses = await Incident.countDocuments({ type: 'near_miss' });
    const totalIncidents = await Incident.countDocuments();
    const avgLeadTime = 17;

    const riskByType = await RiskPrediction.aggregate([
      { $group: { _id: '$riskType', count: { $sum: 1 }, avgScore: { $avg: '$riskScore' } } },
      { $sort: { count: -1 } },
    ]);

    const riskByZone = await RiskPrediction.aggregate([
      { $group: { _id: '$zoneCode', count: { $sum: 1 }, avgScore: { $avg: '$riskScore' } } },
      { $sort: { count: -1 } },
    ]);

    res.json({
      compoundRisksDetected: totalPredictions,
      criticalRisks: criticalPredictions,
      highRisks: highPredictions,
      moderateRisks: moderatePredictions,
      preventedIncidents,
      nearMisses,
      totalIncidents,
      resolvedIncidents,
      avgPredictionLeadTime: avgLeadTime,
      singleSensorBaseline: 'Alert generated at T+25 minutes',
      safeSphereDetection: 'Compound risk detected at T+8 minutes',
      leadTimeImprovement: `${avgLeadTime} minutes earlier detection`,
      riskReductionWithAI: '72% reduction in projected risk within 20 minutes',
      riskByType,
      riskByZone,
      note: 'Metrics based on demo/simulated data for hackathon demonstration',
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const simulateWhatIf = async (req, res) => {
  try {
    const { predictionId, interventions } = req.body;
    let prediction;
    if (predictionId) {
      prediction = await RiskPrediction.findById(predictionId);
    }
    if (!prediction) {
      prediction = await RiskPrediction.findOne({}).sort({ detectedAt: -1 });
    }
    if (!prediction) {
      return res.status(404).json({ error: 'No risk prediction available for simulation' });
    }

    const currentScore = prediction.riskScore;
    const timePoints = [5, 10, 15, 20, 30, 45, 60];

    const level = currentScore >= 80 ? 'critical' : currentScore >= 60 ? 'high' : currentScore >= 35 ? 'moderate' : 'low';
    const rates = {
      low: { noIntervention: 1.2, withIntervention: 0.7 },
      moderate: { noIntervention: 1.8, withIntervention: 0.5 },
      high: { noIntervention: 2.5, withIntervention: 0.4 },
      critical: { noIntervention: 3.5, withIntervention: 0.3 },
    };
    const rate = rates[level];

    const withoutIntervention = timePoints.map(t => ({
      timeMinutes: t,
      projectedRisk: Math.min(100, Math.round(currentScore * Math.exp(rate.noIntervention * t / 30))),
    }));

    const interventionMultiplier = interventions?.length ? Math.max(0.2, 1 - interventions.length * 0.15) : 1;
    const withIntervention = timePoints.map(t => ({
      timeMinutes: t,
      projectedRisk: Math.max(0, Math.round(currentScore * Math.exp(-rate.withIntervention * interventionMultiplier * t / 10))),
    }));

    const defaultInterventions = [
      'Evacuate non-essential personnel from the affected zone',
      'Suspend all hot-work and ignition-source permits',
      'Activate emergency ventilation systems',
      'Isolate gas supply lines to the affected area',
      'Deploy gas monitoring teams for precise leak detection',
      'Pre-position fire response teams',
    ];

    res.json({
      prediction: {
        id: prediction._id,
        riskType: prediction.riskType,
        riskScore: currentScore,
        zoneCode: prediction.zoneCode,
        severity: prediction.severity,
      },
      simulation: {
        withoutIntervention,
        withIntervention,
        currentRisk: currentScore,
        recommendedInterventions: interventions || defaultInterventions,
        riskReduction: Math.max(0, currentScore - withIntervention[withIntervention.length - 1].projectedRisk),
        timeToSafe: withIntervention.find(p => p.projectedRisk < 20)?.timeMinutes || 60,
      },
      disclaimer: 'This is a simulated/modelled projection for demonstration purposes. Actual outcomes may vary based on environmental conditions and intervention effectiveness.',
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
