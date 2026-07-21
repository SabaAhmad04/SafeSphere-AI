import { v4 as uuidv4 } from 'uuid';
import { EmergencyAction, Worker, WorkPermit, Alert, Incident, RiskPrediction, Zone } from '../models/index.js';
import { generateId } from '../utils/helpers.js';

class EmergencyOrchestrator {
  constructor(io) {
    this.io = io;
  }

  async activateEmergency(prediction) {
    const zone = await Zone.findById(prediction.zone);
    if (!zone) return null;

    const workersInZone = await Worker.find({ zone: prediction.zone, isActive: true, status: { $in: ['active', 'at_risk'] } });
    const activePermits = await WorkPermit.find({ zone: prediction.zone, status: { $in: ['active', 'approved'] } });

    const emergency = await EmergencyAction.create({
      emergencyId: generateId('EMRG'),
      riskPrediction: prediction._id,
      zone: prediction.zone,
      zoneCode: prediction.zoneCode,
      type: prediction.riskScore >= 80 ? 'evacuation' : 'area_isolation',
      status: 'initiated',
      description: `Emergency response activated for ${prediction.riskType} in ${prediction.zoneCode}`,
      affectedWorkers: workersInZone.map(w => ({ workerId: w._id, status: 'notified' })),
      isSimulated: true,
      actionsLog: [{
        action: 'Emergency response initiated',
        performedBy: 'SafeSphere AI (Automated)',
        timestamp: new Date(),
        status: 'completed',
        isSimulated: true,
      }],
    });

    for (const worker of workersInZone) {
      await Worker.findByIdAndUpdate(worker._id, { status: 'evacuating' });
    }

    for (const permit of activePermits) {
      await WorkPermit.findByIdAndUpdate(permit._id, {
        status: 'suspended',
        suspendedAt: new Date(),
        suspensionReason: `Auto-suspended: ${prediction.riskType} detected (Risk Score: ${prediction.riskScore}%)`,
      });
      emergency.suspendedPermits.push(permit._id);
    }

    const roles = ['safety_officer', 'plant_manager', 'control_room'];
    const notifications = [];
    for (const role of roles) {
      notifications.push({
        role,
        message: `EMERGENCY: ${prediction.riskType.replace(/_/g, ' ')} detected in ${prediction.zoneCode}. Risk Score: ${prediction.riskScore}%. ${workersInZone.length} worker(s) affected. ${activePermits.length} permit(s) suspended.`,
        sentAt: new Date(),
        method: 'in_app',
      });
    }
    emergency.notifications = notifications;
    await emergency.save();

    const alert = await Alert.create({
      alertId: generateId('ALRT'),
      type: prediction.riskScore >= 80 ? 'emergency' : 'risk_detected',
      title: `EMERGENCY: ${prediction.riskType.replace(/_/g, ' ').toUpperCase()}`,
      message: `Critical risk detected in ${prediction.zoneCode}. Score: ${prediction.riskScore}%. ${workersInZone.length} workers affected. Emergency response activated.`,
      severity: prediction.riskScore >= 80 ? 'emergency' : 'critical',
      zone: prediction.zone,
      zoneCode: prediction.zoneCode,
      riskPrediction: prediction._id,
      targetRoles: roles,
      isSimulated: true,
    });

    const incident = await Incident.create({
      incidentId: generateId('INCD'),
      type: 'ai_detected',
      title: `AI-Prevented: ${prediction.riskType.replace(/_/g, ' ')}`,
      description: `SafeSphere AI detected and initiated preventive response for a potential ${prediction.riskType.replace(/_/g, ' ')} event in ${prediction.zoneCode}. Risk Score: ${prediction.riskScore}%.`,
      zone: prediction.zone,
      zoneCode: prediction.zoneCode,
      severity: prediction.severity,
      riskType: prediction.riskType,
      riskScore: prediction.riskScore,
      rootCause: prediction.explanation,
      contributingFactors: prediction.contributingFactors.map(f => f.factor),
      sensorData: prediction.sensorData,
      actionsTaken: [{
        action: 'Emergency response activated by SafeSphere AI',
        takenBy: 'SafeSphere AI',
        timestamp: new Date(),
      }, ...activePermits.map(p => ({
        action: `Permit ${p.permitNumber} suspended`,
        takenBy: 'SafeSphere AI',
        timestamp: new Date(),
      }))],
      recommendedActions: prediction.recommendedActions,
      affectedWorkers: workersInZone.map(w => w._id),
      permits: activePermits.map(p => p._id),
      riskPrediction: prediction._id,
      timeline: [
        { event: 'Risk detected by Compound Risk Engine', timestamp: prediction.detectedAt, source: 'risk_engine' },
        { event: 'Emergency response initiated', timestamp: new Date(), source: 'emergency_orchestrator' },
        { event: `${workersInZone.length} workers notified to evacuate`, timestamp: new Date(), source: 'emergency_orchestrator' },
        { event: `${activePermits.length} permits suspended`, timestamp: new Date(), source: 'emergency_orchestrator' },
      ],
      isSimulated: true,
    });

    if (this.io) {
      this.io.emit('alert:critical', {
        alert,
        emergency: {
          emergencyId: emergency.emergencyId,
          zoneCode: prediction.zoneCode,
          type: emergency.type,
          affectedWorkers: workersInZone.length,
          suspendedPermits: activePermits.length,
        },
      });
      this.io.emit('emergency:activated', {
        emergencyId: emergency.emergencyId,
        zoneCode: prediction.zoneCode,
        type: emergency.type,
        workers: workersInZone.map(w => ({ id: w._id, name: w.name, status: 'evacuating' })),
        permits: activePermits.map(p => ({ id: p._id, number: p.permitNumber, type: p.type })),
      });
      this.io.to(`zone:${prediction.zoneCode}`).emit('zone:evacuate', {
        zoneCode: prediction.zoneCode,
        message: `EVACUATION ORDER: Leave zone immediately via the safest route.`,
        route: 'Main exit — North corridor — Assembly point B',
      });
    }

    return { emergency, alert, incident, workersAffected: workersInZone.length, permitsSuspended: activePermits.length };
  }
}

export default EmergencyOrchestrator;
