import { Sensor, Zone, Worker, WorkPermit, MaintenanceRecord, Equipment } from '../models/index.js';

const SENSOR_RANGES = {
  methane: { min: 0, max: 100, unit: '%LEL', normalRange: [0, 5], warningRange: [5, 15], criticalRange: [15, 25] },
  co: { min: 0, max: 500, unit: 'ppm', normalRange: [0, 25], warningRange: [25, 100], criticalRange: [100, 200] },
  h2s: { min: 0, max: 100, unit: 'ppm', normalRange: [0, 5], warningRange: [5, 15], criticalRange: [15, 30] },
  oxygen: { min: 0, max: 25, unit: '%', normalRange: [19.5, 23.5], warningRange: [17, 19.5], criticalRange: [14, 17] },
  temperature: { min: 15, max: 200, unit: '°C', normalRange: [20, 60], warningRange: [60, 100], criticalRange: [100, 150] },
  pressure: { min: 0.8, max: 2, unit: 'atm', normalRange: [0.95, 1.05], warningRange: [1.05, 1.15], criticalRange: [1.15, 1.3] },
  smoke: { min: 0, max: 500, unit: 'obs/m', normalRange: [0, 50], warningRange: [50, 150], criticalRange: [150, 300] },
  co2: { min: 0, max: 50000, unit: 'ppm', normalRange: [300, 1000], warningRange: [1000, 5000], criticalRange: [5000, 15000] },
  humidity: { min: 0, max: 100, unit: '%', normalRange: [30, 70], warningRange: [70, 85], criticalRange: [85, 100] },
};

const SCENARIOS = {
  normal: (sensor) => {
    const range = SENSOR_RANGES[sensor.type];
    const base = (range.normalRange[0] + range.normalRange[1]) / 2;
    return base + (Math.random() - 0.5) * (range.normalRange[1] - range.normalRange[0]) * 0.3;
  },
  warning: (sensor) => {
    const range = SENSOR_RANGES[sensor.type];
    if (sensor.type === 'oxygen') return range.warningRange[0] + Math.random() * (range.warningRange[1] - range.warningRange[0]);
    return range.warningRange[0] + Math.random() * (range.warningRange[1] - range.warningRange[0]);
  },
  critical: (sensor) => {
    const range = SENSOR_RANGES[sensor.type];
    return range.criticalRange[0] + Math.random() * (range.criticalRange[1] - range.criticalRange[0]);
  },
};

class IoTSimulator {
  constructor(io) {
    this.io = io;
    this.isRunning = false;
    this.mode = 'normal';
    this.intervalId = null;
    this.demoRunning = false;
    this.demoStep = 0;
    this.demoPhase = 0;
  }

  start(mode = 'normal', intervalMs = 2000) {
    if (this.intervalId) this.stop();
    this.mode = mode;
    this.isRunning = true;
    this.intervalId = setInterval(() => this.tick(), intervalMs);
    console.log(`[Simulator] Started in ${mode} mode`);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('[Simulator] Stopped');
  }

  setMode(mode) {
    this.mode = mode;
    console.log(`[Simulator] Mode changed to ${mode}`);
  }

  async tick() {
    try {
      const sensors = await Sensor.find({ status: 'online' }).populate('zone');
      for (const sensor of sensors) {
        const newValue = this.generateReading(sensor);
        const range = SENSOR_RANGES[sensor.type];
        let status = 'normal';
        if (sensor.type === 'oxygen') {
          if (newValue < range.warningRange[0] || newValue > range.warningRange[1]) status = 'warning';
          if (newValue < range.criticalRange[0]) status = 'critical';
        } else {
          if (newValue >= range.warningRange[0] && newValue < range.criticalRange[0]) status = 'warning';
          if (newValue >= range.criticalRange[0]) status = 'critical';
        }

        await Sensor.findByIdAndUpdate(sensor._id, {
          currentValue: Math.round(newValue * 100) / 100,
          lastReading: new Date(),
          status: status === 'critical' ? 'alarm' : 'online',
        });

        if (this.io) {
          this.io.emit('sensor:update', {
            sensorId: sensor._id,
            code: sensor.code,
            type: sensor.type,
            name: sensor.name,
            zoneCode: sensor.zone?.code,
            value: Math.round(newValue * 100) / 100,
            unit: sensor.unit,
            status,
            timestamp: new Date(),
          });
        }
      }
    } catch (error) {
      console.error('[Simulator] Tick error:', error.message);
    }
  }

  generateReading(sensor) {
    const range = SENSOR_RANGES[sensor.type];
    if (!range) return sensor.currentValue || 0;

    let target;
    if (this.mode === 'normal') {
      target = SCENARIOS.normal(sensor);
    } else if (this.mode === 'warning') {
      target = SCENARIOS.warning(sensor);
    } else if (this.mode === 'critical') {
      target = SCENARIOS.critical(sensor);
    } else if (this.mode === 'demo') {
      target = this.getDemoValue(sensor);
    } else {
      target = sensor.currentValue || (range.normalRange[0] + range.normalRange[1]) / 2;
    }

    const current = sensor.currentValue || target;
    return current + (target - current) * 0.3 + (Math.random() - 0.5) * (range.max * 0.01);
  }

  getDemoValue(sensor) {
    if (!this.demoPhase) return SCENARIOS.normal(sensor);
    const phase = this.demoPhase;
    const zoneCode = sensor.zone?.code;

    if (sensor.type === 'methane') {
      if (zoneCode === 'ZA') {
        const base = phase <= 1 ? 2 : phase === 2 ? 4 : phase === 3 ? 7 : phase === 4 ? 12 : phase === 5 ? 18 : phase === 6 ? 14 : 3;
        return base + (Math.random() - 0.5) * 2;
      }
      if (zoneCode === 'ZC') {
        const base = phase <= 2 ? 3.5 : phase <= 4 ? 6 : 4;
        return base + (Math.random() - 0.5) * 1.5;
      }
    }

    if (sensor.type === 'temperature') {
      if (zoneCode === 'ZA') {
        const base = phase <= 1 ? 35 : phase <= 3 ? 45 : phase <= 5 ? 65 : 40;
        return base + (Math.random() - 0.5) * 5;
      }
      if (zoneCode === 'ZB') {
        const base = phase <= 2 ? 65 : phase <= 4 ? 80 : 70;
        return base + (Math.random() - 0.5) * 8;
      }
    }

    if (sensor.type === 'smoke' && zoneCode === 'ZA') {
      const base = phase <= 2 ? 15 : phase <= 4 ? 40 : phase <= 5 ? 80 : 25;
      return base + (Math.random() - 0.5) * 10;
    }

    if (sensor.type === 'pressure' && zoneCode === 'ZC') {
      const base = phase <= 2 ? 1.02 : phase <= 4 ? 1.08 : 1.04;
      return base + (Math.random() - 0.5) * 0.03;
    }

    return SCENARIOS.normal(sensor);
  }

  async runDemo(io) {
    if (this.demoRunning) return { status: 'already_running' };
    this.demoRunning = true;
    this.demoStep = 0;

    const steps = [
      {
        phase: 0, duration: 5000, mode: 'normal',
        message: 'Phase 1: Normal plant operation — all systems nominal',
        actions: async () => {
          await this.setWorkerStatus('EMP-001', 'active', 'ZA');
          await this.setWorkerStatus('EMP-006', 'active', 'ZA');
        },
      },
      {
        phase: 1, duration: 6000, mode: 'warning',
        message: 'Phase 2: Worker enters Zone A with active hot-work permit',
        actions: async () => {
          await this.activatePermit('PTW-0001');
          await this.setWorkerStatus('EMP-001', 'active', 'ZA');
        },
      },
      {
        phase: 2, duration: 6000, mode: 'warning',
        message: 'Phase 3: Methane levels gradually rising — individual sensor still below alarm threshold',
        actions: async () => {},
      },
      {
        phase: 3, duration: 6000, mode: 'warning',
        message: 'Phase 4: Maintenance activity starts on nearby equipment',
        actions: async () => {
          await this.startMaintenance('EQ-CO-001', 'ZA');
        },
      },
      {
        phase: 4, duration: 6000, mode: 'critical',
        message: 'Phase 5: Compound Risk Engine detects dangerous combination — risk escalating',
        actions: async () => {
          await this.setWorkerStatus('EMP-001', 'at_risk', 'ZA');
          await this.setWorkerStatus('EMP-006', 'at_risk', 'ZA');
        },
      },
      {
        phase: 5, duration: 8000, mode: 'critical',
        message: 'Phase 6: CRITICAL — Emergency response activated, permits suspended, evacuation ordered',
        actions: async () => {
          await this.suspendPermit('PTW-0001');
          await this.setWorkerStatus('EMP-001', 'evacuating', 'ZA');
          await this.setWorkerStatus('EMP-006', 'evacuating', 'ZA');
        },
      },
      {
        phase: 6, duration: 5000, mode: 'normal',
        message: 'Phase 7: Scenario complete — area secured, returning to normal operations',
        actions: async () => {
          await this.resetDemoState();
        },
      },
    ];

    for (const step of steps) {
      this.demoPhase = step.phase;
      this.mode = step.mode;

      if (step.actions) {
        try { await step.actions(); } catch (e) { console.error('[Demo] Step action error:', e.message); }
      }

      if (io) {
        io.emit('demo:step', {
          phase: step.phase,
          message: step.message,
          total: steps.length,
          timestamp: new Date(),
        });
      }
      await this.sleep(step.duration);
    }

    this.demoRunning = false;
    this.demoPhase = 0;
    this.mode = 'normal';
    if (io) io.emit('demo:complete');
    return { status: 'completed' };
  }

  async activatePermit(permitNumber) {
    try {
      await WorkPermit.findOneAndUpdate(
        { permitNumber },
        { status: 'active', validFrom: new Date() }
      );
      if (this.io) {
        this.io.emit('permit:activated', { permitNumber, message: `Permit ${permitNumber} activated` });
      }
    } catch (e) { console.error('[Demo] activatePermit error:', e.message); }
  }

  async suspendPermit(permitNumber) {
    try {
      await WorkPermit.findOneAndUpdate(
        { permitNumber },
        { status: 'suspended', suspendedAt: new Date(), suspensionReason: 'Auto-suspended: Compound explosion risk detected' }
      );
      if (this.io) {
        this.io.emit('permit:flagged', { permitNumber, message: `Permit ${permitNumber} SUSPENDED — danger detected` });
      }
    } catch (e) { console.error('[Demo] suspendPermit error:', e.message); }
  }

  async setWorkerStatus(employeeId, status, zoneCode) {
    try {
      const zone = await Zone.findOne({ code: zoneCode });
      await Worker.findOneAndUpdate(
        { employeeId },
        { status, zone: zone?._id, zoneCode, lastSeen: new Date() }
      );
      if (this.io) {
        this.io.emit('worker:location', { employeeId, status, zoneCode });
      }
    } catch (e) { console.error('[Demo] setWorkerStatus error:', e.message); }
  }

  async startMaintenance(equipmentCode, zoneCode) {
    try {
      const equipment = await Equipment.findOne({ code: equipmentCode });
      if (equipment) {
        await MaintenanceRecord.findOneAndUpdate(
          { equipmentCode },
          { status: 'in_progress', startDate: new Date(), isActive: true },
          { upsert: true, new: true }
        );
        if (this.io) {
          this.io.emit('maintenance:started', { equipmentCode, zoneCode, message: `Maintenance started on ${equipmentCode}` });
        }
      }
    } catch (e) { console.error('[Demo] startMaintenance error:', e.message); }
  }

  async resetDemoState() {
    try {
      await Worker.updateMany({ employeeId: { $in: ['EMP-001', 'EMP-006'] } }, { status: 'active' });
      const sensors = await Sensor.find({});
      for (const s of sensors) {
        const range = SENSOR_RANGES[s.type];
        if (range) {
          const normal = (range.normalRange[0] + range.normalRange[1]) / 2;
          await Sensor.findByIdAndUpdate(s._id, { currentValue: Math.round(normal * 100) / 100, status: 'online' });
        }
      }
      await Zone.updateMany({}, { currentRiskLevel: 'safe', currentRiskScore: 0 });
    } catch (e) { console.error('[Demo] resetDemoState error:', e.message); }
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  getDemoStatus() {
    return { isRunning: this.demoRunning, step: this.demoStep, mode: this.mode };
  }
}

export { SENSOR_RANGES };
export default IoTSimulator;
