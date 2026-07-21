import { Sensor, Zone, WorkPermit, MaintenanceRecord, Worker, Equipment, RiskPrediction } from '../models/index.js';
import { generateId } from '../utils/helpers.js';

const RISK_RULES = [
  {
    id: 'explosion_gas_hotwork',
    name: 'Explosion Risk: Gas + Hot Work',
    type: 'explosion_risk',
    conditions: (data) => {
      const hasGas = data.sensors.some(s => ['methane', 'h2s'].includes(s.type) && s.currentValue > s.warningThreshold * 0.7);
      const hasHotWork = data.permits.some(p => p.type === 'hot_work' && ['active', 'approved'].includes(p.status));
      return hasGas && hasHotWork;
    },
    calculateScore: (data) => {
      let score = 0;
      const factors = [];
      const gasSensors = data.sensors.filter(s => ['methane', 'h2s'].includes(s.type));
      gasSensors.forEach(s => {
        const ratio = s.currentValue / s.warningThreshold;
        if (ratio > 0.7) {
          const weight = Math.min(40, Math.round(ratio * 35));
          score += weight;
          factors.push({
            factor: `Elevated ${s.type.toUpperCase()} concentration`,
            weight,
            description: `${s.name}: ${s.currentValue}${s.unit} (warning at ${s.warningThreshold}${s.unit})`,
            sensorValue: s.currentValue,
            threshold: s.warningThreshold,
          });
        }
      });
      const hotWorkPermits = data.permits.filter(p => p.type === 'hot_work' && ['active', 'approved'].includes(p.status));
      if (hotWorkPermits.length > 0) {
        const weight = 25;
        score += weight;
        factors.push({ factor: 'Active hot-work permit', weight, description: `${hotWorkPermits.length} active hot-work permit(s) in zone`, sensorValue: hotWorkPermits.length, threshold: 0 });
      }
      if (data.maintenanceCount > 0) {
        const weight = Math.min(15, 10 + data.maintenanceCount * 5);
        score += weight;
        factors.push({ factor: 'Equipment maintenance activity', weight, description: `${data.maintenanceCount} active maintenance operations nearby`, sensorValue: data.maintenanceCount, threshold: 0 });
      }
      if (data.workerCount > 0) {
        const weight = Math.min(15, 8 + data.workerCount * 4);
        score += weight;
        factors.push({ factor: 'Worker proximity', weight, description: `${data.workerCount} worker(s) in affected zone`, sensorValue: data.workerCount, threshold: 0 });
      }
      return { score: Math.min(100, score), factors };
    }
  },
  {
    id: 'fire_temp_maintenance',
    name: 'Fire Risk: High Temperature + Maintenance',
    type: 'fire_risk',
    conditions: (data) => {
      const hasHighTemp = data.sensors.some(s => s.type === 'temperature' && s.currentValue > s.warningThreshold * 0.8);
      const hasMaintenance = data.maintenanceCount > 0;
      return hasHighTemp && hasMaintenance;
    },
    calculateScore: (data) => {
      let score = 0;
      const factors = [];
      const tempSensors = data.sensors.filter(s => s.type === 'temperature');
      tempSensors.forEach(s => {
        const ratio = s.currentValue / s.warningThreshold;
        if (ratio > 0.8) {
          const weight = Math.min(35, Math.round(ratio * 30));
          score += weight;
          factors.push({ factor: 'Elevated temperature', weight, description: `${s.name}: ${s.currentValue}${s.unit}`, sensorValue: s.currentValue, threshold: s.warningThreshold });
        }
      });
      if (data.maintenanceCount > 0) {
        const weight = 20;
        score += weight;
        factors.push({ factor: 'Active maintenance', weight, description: `${data.maintenanceCount} maintenance operations`, sensorValue: data.maintenanceCount, threshold: 0 });
      }
      const smokeSensors = data.sensors.filter(s => s.type === 'smoke');
      smokeSensors.forEach(s => {
        if (s.currentValue > s.warningThreshold * 0.5) {
          const weight = 15;
          score += weight;
          factors.push({ factor: 'Smoke detection', weight, description: `${s.name}: ${s.currentValue}${s.unit}`, sensorValue: s.currentValue, threshold: s.warningThreshold });
        }
      });
      if (data.workerCount > 0) {
        const weight = 10;
        score += weight;
        factors.push({ factor: 'Worker presence', weight, description: `${data.workerCount} worker(s) at risk`, sensorValue: data.workerCount, threshold: 0 });
      }
      return { score: Math.min(100, score), factors };
    }
  },
  {
    id: 'toxic_h2s',
    name: 'Toxic Exposure: H2S Detection',
    type: 'toxic_exposure',
    conditions: (data) => {
      return data.sensors.some(s => s.type === 'h2s' && s.currentValue > s.warningThreshold * 0.6);
    },
    calculateScore: (data) => {
      let score = 0;
      const factors = [];
      const h2sSensors = data.sensors.filter(s => s.type === 'h2s');
      h2sSensors.forEach(s => {
        const ratio = s.currentValue / s.warningThreshold;
        if (ratio > 0.6) {
          const weight = Math.min(45, Math.round(ratio * 40));
          score += weight;
          factors.push({ factor: 'H2S concentration elevated', weight, description: `${s.name}: ${s.currentValue}${s.unit}`, sensorValue: s.currentValue, threshold: s.warningThreshold });
        }
      });
      if (data.workerCount > 0) {
        const weight = 20;
        score += weight;
        factors.push({ factor: 'Workers in affected area', weight, description: `${data.workerCount} worker(s) potentially exposed`, sensorValue: data.workerCount, threshold: 0 });
      }
      return { score: Math.min(100, score), factors };
    }
  },
  {
    id: 'oxygen_deficiency',
    name: 'Oxygen Deficiency Risk',
    type: 'oxygen_deficiency',
    conditions: (data) => {
      return data.sensors.some(s => s.type === 'oxygen' && s.currentValue < s.warningThreshold);
    },
    calculateScore: (data) => {
      let score = 0;
      const factors = [];
      const o2Sensors = data.sensors.filter(s => s.type === 'oxygen');
      o2Sensors.forEach(s => {
        if (s.currentValue < s.warningThreshold) {
          const deficit = s.warningThreshold - s.currentValue;
          const weight = Math.min(50, Math.round(deficit * 10));
          score += weight;
          factors.push({ factor: 'Low oxygen level', weight, description: `${s.name}: ${s.currentValue}% (minimum safe: ${s.warningThreshold}%)`, sensorValue: s.currentValue, threshold: s.warningThreshold });
        }
      });
      if (data.workerCount > 0) {
        const weight = 15;
        score += weight;
        factors.push({ factor: 'Workers in low-oxygen area', weight, description: `${data.workerCount} worker(s) at risk of asphyxiation`, sensorValue: data.workerCount, threshold: 0 });
      }
      return { score: Math.min(100, score), factors };
    }
  },
  {
    id: 'pressure_anomaly',
    name: 'Pressure Anomaly Risk',
    type: 'pressure_anomaly',
    conditions: (data) => {
      return data.sensors.some(s => s.type === 'pressure' && (s.currentValue > s.warningThreshold || s.currentValue < s.minThreshold));
    },
    calculateScore: (data) => {
      let score = 0;
      const factors = [];
      const pressureSensors = data.sensors.filter(s => s.type === 'pressure');
      pressureSensors.forEach(s => {
        const highRatio = s.currentValue / s.warningThreshold;
        const lowRatio = s.minThreshold > 0 ? s.minThreshold / s.currentValue : 0;
        if (highRatio > 1 || lowRatio > 1) {
          const weight = Math.min(35, Math.round(Math.max(highRatio, lowRatio) * 25));
          score += weight;
          factors.push({ factor: 'Pressure outside safe range', weight, description: `${s.name}: ${s.currentValue}${s.unit}`, sensorValue: s.currentValue, threshold: s.warningThreshold });
        }
      });
      if (data.maintenanceCount > 0) {
        const weight = 15;
        score += weight;
        factors.push({ factor: 'Maintenance on pressurized systems', weight, description: `${data.maintenanceCount} maintenance operations`, sensorValue: data.maintenanceCount, threshold: 0 });
      }
      return { score: Math.min(100, score), factors };
    }
  },
  {
    id: 'confined_space',
    name: 'Confined Space Entry Risk',
    type: 'confined_space_risk',
    conditions: (data) => {
      const hasConfinedPermit = data.permits.some(p => p.type === 'confined_space' && ['active', 'approved'].includes(p.status));
      const hasAtmosphereIssue = data.sensors.some(s =>
        (s.type === 'oxygen' && s.currentValue < 19.5) ||
        (s.type === 'h2s' && s.currentValue > s.warningThreshold * 0.5) ||
        (s.type === 'methane' && s.currentValue > s.warningThreshold * 0.5)
      );
      return hasConfinedPermit && hasAtmosphereIssue;
    },
    calculateScore: (data) => {
      let score = 0;
      const factors = [];
      const hasConfinedPermit = data.permits.some(p => p.type === 'confined_space' && ['active', 'approved'].includes(p.status));
      if (hasConfinedPermit) {
        const weight = 25;
        score += weight;
        factors.push({ factor: 'Active confined space permit', weight, description: 'Worker(s) inside confined space', sensorValue: 1, threshold: 0 });
      }
      const o2Sensor = data.sensors.find(s => s.type === 'oxygen');
      if (o2Sensor && o2Sensor.currentValue < 19.5) {
        const weight = 30;
        score += weight;
        factors.push({ factor: 'Oxygen below safe level', weight, description: `${o2Sensor.currentValue}% O2`, sensorValue: o2Sensor.currentValue, threshold: 19.5 });
      }
      return { score: Math.min(100, score), factors };
    }
  },
];

class CompoundRiskEngine {
  constructor(io) {
    this.io = io;
  }

  async evaluateZone(zoneId) {
    const zone = await Zone.findById(zoneId);
    if (!zone) return null;

    const [sensors, permits, maintenanceRecords, workers, equipment] = await Promise.all([
      Sensor.find({ zone: zoneId }),
      WorkPermit.find({ zone: zoneId, status: { $in: ['active', 'approved'] } }),
      MaintenanceRecord.find({ zone: zoneId, isActive: true, status: { $in: ['planned', 'in_progress'] } }),
      Worker.find({ zone: zoneId, isActive: true, status: { $in: ['active', 'at_risk'] } }),
      Equipment.find({ zone: zoneId }),
    ]);

    const data = {
      zone,
      sensors: sensors.map(s => ({
        type: s.type,
        name: s.name,
        currentValue: s.currentValue,
        warningThreshold: s.warningThreshold,
        criticalThreshold: s.criticalThreshold,
        unit: s.unit,
        status: s.status,
      })),
      permits,
      maintenanceCount: maintenanceRecords.length,
      workerCount: workers.length,
      equipmentCount: equipment.length,
      workerIds: workers.map(w => w._id),
      permitIds: permits.map(p => p._id),
      maintenanceIds: maintenanceRecords.map(m => m._id),
    };

    let highestRisk = null;
    let highestScore = 0;

    for (const rule of RISK_RULES) {
      if (rule.conditions(data)) {
        const { score, factors } = rule.calculateScore(data);
        if (score > highestScore) {
          highestScore = score;
          highestRisk = { rule, score, factors };
        }
      }
    }

    if (!highestRisk) {
      const tempMax = Math.max(...data.sensors.map(s => {
        if (s.criticalThreshold > 0) return s.currentValue / s.criticalThreshold;
        return 0;
      }), 0);

      if (tempMax > 0.5) {
        highestScore = Math.round(tempMax * 30);
        highestRisk = {
          rule: { id: 'general', name: 'Elevated Sensor Activity', type: 'compound_risk' },
          score: highestScore,
          factors: data.sensors
            .filter(s => s.currentValue > s.warningThreshold * 0.5)
            .map(s => ({
              factor: `${s.type.toUpperCase()} elevated`,
              weight: Math.round((s.currentValue / s.warningThreshold) * 15),
              description: `${s.name}: ${s.currentValue}${s.unit}`,
              sensorValue: s.currentValue,
              threshold: s.warningThreshold,
            }))
        };
      }
    }

    if (!highestRisk) {
      await Zone.findByIdAndUpdate(zoneId, { currentRiskLevel: 'safe', currentRiskScore: 0 });
      return { riskLevel: 'safe', score: 0, predictions: [] };
    }

    const riskLevel = highestScore >= 80 ? 'critical' : highestScore >= 60 ? 'high' : highestScore >= 35 ? 'moderate' : 'safe';
    const severity = riskLevel;

    const prediction = await RiskPrediction.create({
      riskId: generateId('RISK'),
      zone: zoneId,
      zoneCode: zone.code,
      riskType: highestRisk.rule.type,
      severity,
      riskScore: highestScore,
      contributingFactors: highestRisk.factors,
      sensorData: data.sensors.map(s => ({
        sensorId: s.name,
        sensorType: s.type,
        value: s.currentValue,
        unit: s.unit,
        status: s.status,
      })),
      affectedWorkers: data.workerIds,
      activePermits: data.permitIds,
      maintenanceActivities: data.maintenanceIds,
      explanation: this.generateExplanation(highestRisk, data),
      recommendedActions: this.generateActions(highestRisk.rule.type, severity, data),
      status: 'detected',
      predictedTimeline: this.generateTimeline(highestScore),
    });

    await Zone.findByIdAndUpdate(zoneId, { currentRiskLevel: riskLevel, currentRiskScore: highestScore });

    if (this.io) {
      this.io.to(`zone:${zone.code}`).emit('risk:detected', {
        prediction,
        zone: { code: zone.code, name: zone.name, riskLevel, riskScore: highestScore },
      });
      this.io.emit('risk:update', {
        zoneCode: zone.code,
        riskLevel,
        riskScore: highestScore,
        riskType: highestRisk.rule.type,
      });
    }

    return { riskLevel, score: highestScore, prediction };
  }

  generateExplanation(risk, data) {
    const sorted = [...risk.factors].sort((a, b) => b.weight - a.weight);
    return sorted.map((f, i) => `${i + 1}. ${f.factor} (+${f.weight}%): ${f.description}`).join('\n');
  }

  generateActions(riskType, severity, data) {
    const actions = [];
    if (severity === 'critical' || severity === 'high') {
      actions.push('Immediately evacuate non-essential personnel from the zone');
      actions.push('Suspend all hot-work and ignition-source permits in the area');
    }
    if (riskType === 'explosion_risk') {
      actions.push('Isolate gas supply lines to the affected area');
      actions.push('Activate emergency ventilation systems');
      actions.push('Deploy gas monitoring teams for precise leak detection');
    }
    if (riskType === 'fire_risk') {
      actions.push('Pre-position fire response teams');
      actions.push('Ensure fire suppression systems are armed');
    }
    if (riskType === 'toxic_exposure' || riskType === 'oxygen_deficiency') {
      actions.push('Deploy atmospheric monitoring equipment');
      actions.push('Ensure SCBA equipment is available at zone entry points');
    }
    if (data.maintenanceCount > 0) {
      actions.push('Halt nearby maintenance activities');
    }
    actions.push('Conduct visual assessment of the affected area');
    actions.push('Review historical incident data for similar scenarios');
    return actions;
  }

  generateTimeline(currentScore) {
    const rates = {
      low: { noIntervention: 1.2, withIntervention: 0.7 },
      moderate: { noIntervention: 1.8, withIntervention: 0.5 },
      high: { noIntervention: 2.5, withIntervention: 0.4 },
      critical: { noIntervention: 3.5, withIntervention: 0.3 },
    };
    const level = currentScore >= 80 ? 'critical' : currentScore >= 60 ? 'high' : currentScore >= 35 ? 'moderate' : 'low';
    const rate = rates[level];
    const timePoints = [5, 10, 15, 20, 30, 45, 60];
    const noIntervention = timePoints.map(t => ({
      timeMinutes: t,
      projectedRisk: Math.min(100, Math.round(currentScore * Math.exp(rate.noIntervention * t / 30)))
    }));
    const withIntervention = timePoints.map(t => ({
      timeMinutes: t,
      projectedRisk: Math.max(0, Math.round(currentScore * Math.exp(-rate.withIntervention * t / 10)))
    }));
    return { currentRisk: currentScore, withoutIntervention: noIntervention, withIntervention };
  }
}

export default CompoundRiskEngine;
