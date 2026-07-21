import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/safesphere';

const userSchema = new mongoose.Schema({ name: String, email: String, password: String, role: String, zone: String, isActive: Boolean }, { timestamps: true });
const zoneSchema = new mongoose.Schema({ name: String, code: String, type: String, hazardClass: String, coordinates: { lat: Number, lng: Number }, area: Number, maxWorkers: Number, currentRiskLevel: String, currentRiskScore: Number, isActive: Boolean }, { timestamps: true });
const sensorSchema = new mongoose.Schema({ name: String, code: String, type: String, zone: mongoose.Schema.Types.ObjectId, location: { lat: Number, lng: Number }, unit: String, minThreshold: Number, warningThreshold: Number, criticalThreshold: Number, maxValue: Number, currentValue: Number, status: String }, { timestamps: true });
const workerSchema = new mongoose.Schema({ name: String, employeeId: String, role: String, department: String, zone: mongoose.Schema.Types.ObjectId, zoneCode: String, location: { lat: Number, lng: Number }, status: String, certifications: [String], isActive: Boolean }, { timestamps: true });
const equipmentSchema = new mongoose.Schema({ name: String, code: String, type: String, zone: mongoose.Schema.Types.ObjectId, zoneCode: String, status: String, criticality: String, location: { lat: Number, lng: Number } }, { timestamps: true });
const maintenanceSchema = new mongoose.Schema({ equipment: mongoose.Schema.Types.ObjectId, equipmentCode: String, zone: mongoose.Schema.Types.ObjectId, zoneCode: String, type: String, status: String, description: String, assignedTo: [String], startDate: Date, endDate: Date, isActive: Boolean, hazards: [String] }, { timestamps: true });
const permitSchema = new mongoose.Schema({ permitNumber: String, type: String, title: String, description: String, zone: mongoose.Schema.Types.ObjectId, zoneCode: String, issuedTo: mongoose.Schema.Types.ObjectId, issuedBy: mongoose.Schema.Types.ObjectId, status: String, safetyCheckResult: { status: String, factors: [String], explanation: String }, validFrom: Date, validUntil: Date, conditions: [String] }, { timestamps: true });
const incidentSchema = new mongoose.Schema({ incidentId: String, type: String, title: String, description: String, zone: mongoose.Schema.Types.ObjectId, zoneCode: String, severity: String, riskType: String, riskScore: Number, rootCause: String, contributingFactors: [String], sensorData: [mongoose.Schema.Types.Mixed], actionsTaken: [mongoose.Schema.Types.Mixed], recommendedActions: [String], timeline: [mongoose.Schema.Types.Mixed], status: String, isSimulated: Boolean }, { timestamps: true });
const alertSchema = new mongoose.Schema({ alertId: String, type: String, title: String, message: String, severity: String, zone: mongoose.Schema.Types.ObjectId, zoneCode: String, riskPrediction: mongoose.Schema.Types.ObjectId, targetRoles: [String], isSimulated: Boolean }, { timestamps: true });

const User = mongoose.model('User', userSchema);
const Zone = mongoose.model('Zone', zoneSchema);
const Sensor = mongoose.model('Sensor', sensorSchema);
const Worker = mongoose.model('Worker', workerSchema);
const Equipment = mongoose.model('Equipment', equipmentSchema);
const MaintenanceRecord = mongoose.model('MaintenanceRecord', maintenanceSchema);
const WorkPermit = mongoose.model('WorkPermit', permitSchema);
const IncidentModel = mongoose.model('Incident', incidentSchema);
const AlertModel = mongoose.model('Alert', alertSchema);

const seed = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    await Promise.all([
      User.deleteMany({}), Zone.deleteMany({}), Sensor.deleteMany({}),
      Worker.deleteMany({}), Equipment.deleteMany({}), MaintenanceRecord.deleteMany({}),
      WorkPermit.deleteMany({}), IncidentModel.deleteMany({}), AlertModel.deleteMany({})
    ]);
    console.log('Cleared existing data');

    const hash = await bcrypt.hash('demo123', 10);
    const users = await User.insertMany([
      { name: 'Sarah Chen', email: 'safety@safesphere.ai', password: hash, role: 'safety_officer', isActive: true },
      { name: 'James Wilson', email: 'manager@safesphere.ai', password: hash, role: 'plant_manager', isActive: true },
      { name: 'Alex Rivera', email: 'control@safesphere.ai', password: hash, role: 'control_room', isActive: true },
      { name: 'Maria Santos', email: 'worker@safesphere.ai', password: hash, role: 'worker', zone: 'ZA', isActive: true },
    ]);
    console.log(`Created ${users.length} users`);

    const zones = await Zone.insertMany([
      { name: 'Coke Oven', code: 'ZA', type: 'hazardous', hazardClass: 'high', coordinates: { lat: -33.86, lng: 151.2 }, area: 5000, maxWorkers: 15, currentRiskLevel: 'safe', currentRiskScore: 0, isActive: true },
      { name: 'Blast Furnace', code: 'ZB', type: 'production', hazardClass: 'high', coordinates: { lat: -33.861, lng: 151.205 }, area: 8000, maxWorkers: 20, currentRiskLevel: 'safe', currentRiskScore: 0, isActive: true },
      { name: 'Gas Storage', code: 'ZC', type: 'storage', hazardClass: 'critical', coordinates: { lat: -33.859, lng: 151.21 }, area: 3000, maxWorkers: 8, currentRiskLevel: 'safe', currentRiskScore: 0, isActive: true },
      { name: 'Maintenance Workshop', code: 'ZD', type: 'maintenance', hazardClass: 'moderate', coordinates: { lat: -33.862, lng: 151.215 }, area: 4000, maxWorkers: 12, currentRiskLevel: 'safe', currentRiskScore: 0, isActive: true },
      { name: 'Control Room', code: 'ZE', type: 'control', hazardClass: 'none', coordinates: { lat: -33.858, lng: 151.22 }, area: 1000, maxWorkers: 10, currentRiskLevel: 'safe', currentRiskScore: 0, isActive: true },
    ]);
    console.log(`Created ${zones.length} zones`);

    const zoneMap = {};
    zones.forEach(z => zoneMap[z.code] = z);

    const sensors = await Sensor.insertMany([
      { name: 'Methane Detector ZA-01', code: 'SEN-CH4-001', type: 'methane', zone: zoneMap.ZA._id, location: { lat: -33.86, lng: 151.2 }, unit: '%LEL', minThreshold: 0, warningThreshold: 10, criticalThreshold: 20, maxValue: 50, currentValue: 2.1, status: 'online' },
      { name: 'CO Detector ZA-02', code: 'SEN-CO-001', type: 'co', zone: zoneMap.ZA._id, location: { lat: -33.8605, lng: 151.2005 }, unit: 'ppm', minThreshold: 0, warningThreshold: 50, criticalThreshold: 100, maxValue: 200, currentValue: 12, status: 'online' },
      { name: 'Temperature Sensor ZA-03', code: 'SEN-T-001', type: 'temperature', zone: zoneMap.ZA._id, location: { lat: -33.861, lng: 151.199 }, unit: '°C', minThreshold: 15, warningThreshold: 80, criticalThreshold: 120, maxValue: 200, currentValue: 42, status: 'online' },
      { name: 'Smoke Detector ZA-04', code: 'SEN-SMK-002', type: 'smoke', zone: zoneMap.ZA._id, location: { lat: -33.8598, lng: 151.2008 }, unit: 'obs/m', minThreshold: 0, warningThreshold: 100, criticalThreshold: 200, maxValue: 500, currentValue: 18, status: 'online' },
      { name: 'Methane Detector ZC-01', code: 'SEN-CH4-002', type: 'methane', zone: zoneMap.ZC._id, location: { lat: -33.859, lng: 151.21 }, unit: '%LEL', minThreshold: 0, warningThreshold: 10, criticalThreshold: 20, maxValue: 50, currentValue: 3.5, status: 'online' },
      { name: 'H2S Detector ZC-02', code: 'SEN-H2S-001', type: 'h2s', zone: zoneMap.ZC._id, location: { lat: -33.8595, lng: 151.211 }, unit: 'ppm', minThreshold: 0, warningThreshold: 10, criticalThreshold: 20, maxValue: 50, currentValue: 1.8, status: 'online' },
      { name: 'Pressure Sensor ZC-03', code: 'SEN-P-001', type: 'pressure', zone: zoneMap.ZC._id, location: { lat: -33.8585, lng: 151.21 }, unit: 'atm', minThreshold: 0.9, warningThreshold: 1.1, criticalThreshold: 1.2, maxValue: 2, currentValue: 1.02, status: 'online' },
      { name: 'Oxygen Sensor ZC-04', code: 'SEN-O2-002', type: 'oxygen', zone: zoneMap.ZC._id, location: { lat: -33.8588, lng: 151.2095 }, unit: '%', minThreshold: 19.5, warningThreshold: 19.5, criticalThreshold: 17, maxValue: 25, currentValue: 20.9, status: 'online' },
      { name: 'Temperature Sensor ZB-01', code: 'SEN-T-002', type: 'temperature', zone: zoneMap.ZB._id, location: { lat: -33.861, lng: 151.205 }, unit: '°C', minThreshold: 15, warningThreshold: 90, criticalThreshold: 130, maxValue: 200, currentValue: 65, status: 'online' },
      { name: 'Smoke Detector ZB-02', code: 'SEN-SMK-001', type: 'smoke', zone: zoneMap.ZB._id, location: { lat: -33.8615, lng: 151.206 }, unit: 'obs/m', minThreshold: 0, warningThreshold: 100, criticalThreshold: 200, maxValue: 500, currentValue: 15, status: 'online' },
      { name: 'Pressure Sensor ZB-03', code: 'SEN-P-002', type: 'pressure', zone: zoneMap.ZB._id, location: { lat: -33.8612, lng: 151.2045 }, unit: 'atm', minThreshold: 0.9, warningThreshold: 1.15, criticalThreshold: 1.25, maxValue: 2, currentValue: 1.01, status: 'online' },
      { name: 'Oxygen Sensor ZD-01', code: 'SEN-O2-001', type: 'oxygen', zone: zoneMap.ZD._id, location: { lat: -33.862, lng: 151.215 }, unit: '%', minThreshold: 19.5, warningThreshold: 19.5, criticalThreshold: 17, maxValue: 25, currentValue: 20.8, status: 'online' },
      { name: 'CO2 Sensor ZD-02', code: 'SEN-CO2-001', type: 'co2', zone: zoneMap.ZD._id, location: { lat: -33.8625, lng: 151.216 }, unit: 'ppm', minThreshold: 300, warningThreshold: 2000, criticalThreshold: 5000, maxValue: 10000, currentValue: 450, status: 'online' },
      { name: 'CO Detector ZD-03', code: 'SEN-CO-002', type: 'co', zone: zoneMap.ZD._id, location: { lat: -33.8622, lng: 151.2155 }, unit: 'ppm', minThreshold: 0, warningThreshold: 50, criticalThreshold: 100, maxValue: 200, currentValue: 8, status: 'online' },
    ]);
    console.log(`Created ${sensors.length} sensors`);

    const workers = await Worker.insertMany([
      { name: 'John Martinez', employeeId: 'EMP-001', role: 'welder', department: 'maintenance', zone: zoneMap.ZA._id, zoneCode: 'ZA', location: { lat: -33.8602, lng: 151.2002 }, status: 'active', certifications: ['hot_work', 'confined_space'], isActive: true },
      { name: 'Priya Patel', employeeId: 'EMP-002', role: 'operator', department: 'operations', zone: zoneMap.ZB._id, zoneCode: 'ZB', location: { lat: -33.8612, lng: 151.2052 }, status: 'active', certifications: ['general'], isActive: true },
      { name: 'Tom Anderson', employeeId: 'EMP-003', role: 'technician', department: 'maintenance', zone: zoneMap.ZD._id, zoneCode: 'ZD', location: { lat: -33.8622, lng: 151.2152 }, status: 'active', certifications: ['electrical', 'height_work'], isActive: true },
      { name: 'Li Wei', employeeId: 'EMP-004', role: 'safety_analyst', department: 'safety', zone: zoneMap.ZE._id, zoneCode: 'ZE', location: { lat: -33.8582, lng: 151.2202 }, status: 'active', certifications: ['safety_inspection'], isActive: true },
      { name: 'Ana Rodriguez', employeeId: 'EMP-005', role: 'operator', department: 'operations', zone: zoneMap.ZC._id, zoneCode: 'ZC', location: { lat: -33.8592, lng: 151.2102 }, status: 'active', certifications: ['gas_handling'], isActive: true },
      { name: 'David Kim', employeeId: 'EMP-006', role: 'supervisor', department: 'operations', zone: zoneMap.ZA._id, zoneCode: 'ZA', location: { lat: -33.8608, lng: 151.2008 }, status: 'active', certifications: ['hot_work', 'confined_space', 'supervision'], isActive: true },
      { name: 'Rachel Green', employeeId: 'EMP-007', role: 'engineer', department: 'engineering', zone: zoneMap.ZB._id, zoneCode: 'ZB', location: { lat: -33.8608, lng: 151.2048 }, status: 'active', certifications: ['general', 'supervision'], isActive: true },
      { name: 'Omar Hassan', employeeId: 'EMP-008', role: 'operator', department: 'operations', zone: zoneMap.ZA._id, zoneCode: 'ZA', location: { lat: -33.8595, lng: 151.201 }, status: 'active', certifications: ['hot_work'], isActive: true },
    ]);
    console.log(`Created ${workers.length} workers`);

    const equipment = await Equipment.insertMany([
      { name: 'Coke Oven Battery #1', code: 'EQ-CO-001', type: 'coke_oven', zone: zoneMap.ZA._id, zoneCode: 'ZA', status: 'operational', criticality: 'critical', location: { lat: -33.86, lng: 151.201 } },
      { name: 'Coke Oven Battery #2', code: 'EQ-CO-002', type: 'coke_oven', zone: zoneMap.ZA._id, zoneCode: 'ZA', status: 'operational', criticality: 'critical', location: { lat: -33.8605, lng: 151.2015 } },
      { name: 'Gas Recovery System', code: 'EQ-GR-001', type: 'gas_recovery', zone: zoneMap.ZA._id, zoneCode: 'ZA', status: 'operational', criticality: 'high', location: { lat: -33.8598, lng: 151.2005 } },
      { name: 'Blast Furnace #3', code: 'EQ-BF-001', type: 'blast_furnace', zone: zoneMap.ZB._id, zoneCode: 'ZB', status: 'operational', criticality: 'critical', location: { lat: -33.861, lng: 151.206 } },
      { name: 'Hot Blast Stove', code: 'EQ-HB-001', type: 'hot_blast', zone: zoneMap.ZB._id, zoneCode: 'ZB', status: 'operational', criticality: 'high', location: { lat: -33.8613, lng: 151.2055 } },
      { name: 'Gas Holder Tank A', code: 'EQ-GH-001', type: 'gas_storage', zone: zoneMap.ZC._id, zoneCode: 'ZC', status: 'operational', criticality: 'critical', location: { lat: -33.859, lng: 151.211 } },
      { name: 'Gas Holder Tank B', code: 'EQ-GH-002', type: 'gas_storage', zone: zoneMap.ZC._id, zoneCode: 'ZC', status: 'operational', criticality: 'critical', location: { lat: -33.8588, lng: 151.2105 } },
      { name: 'CNC Lathe #2', code: 'EQ-CN-001', type: 'machine_tool', zone: zoneMap.ZD._id, zoneCode: 'ZD', status: 'maintenance', criticality: 'medium', location: { lat: -33.862, lng: 151.216 } },
      { name: 'Overhead Crane #1', code: 'EQ-CR-001', type: 'crane', zone: zoneMap.ZD._id, zoneCode: 'ZD', status: 'operational', criticality: 'high', location: { lat: -33.8622, lng: 151.217 } },
      { name: 'Hydraulic Press', code: 'EQ-HP-001', type: 'press', zone: zoneMap.ZD._id, zoneCode: 'ZD', status: 'operational', criticality: 'medium', location: { lat: -33.8618, lng: 151.2158 } },
    ]);
    console.log(`Created ${equipment.length} equipment`);

    const maintenance = await MaintenanceRecord.insertMany([
      { equipment: equipment[7]._id, equipmentCode: 'EQ-CN-001', zone: zoneMap.ZD._id, zoneCode: 'ZD', type: 'scheduled', status: 'in_progress', description: 'Annual overhaul of CNC Lathe #2 — spindle bearing replacement', assignedTo: ['EMP-003'], startDate: new Date(), endDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), isActive: true, hazards: ['moving_parts', 'electrical'] },
      { equipment: equipment[0]._id, equipmentCode: 'EQ-CO-001', zone: zoneMap.ZA._id, zoneCode: 'ZA', type: 'preventive', status: 'planned', description: 'Scheduled inspection of coke oven door seals', assignedTo: ['EMP-001'], startDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), isActive: true, hazards: ['heat', 'gas'] },
      { equipment: equipment[2]._id, equipmentCode: 'EQ-GR-001', zone: zoneMap.ZA._id, zoneCode: 'ZA', type: 'corrective', status: 'planned', description: 'Repair gas recovery compressor valve — reduced throughput detected', assignedTo: ['EMP-008'], startDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), isActive: true, hazards: ['gas', 'pressure'] },
    ]);
    console.log(`Created ${maintenance.length} maintenance records`);

    const permits = await WorkPermit.insertMany([
      { permitNumber: 'PTW-0001', type: 'hot_work', title: 'Welding repair on support bracket', description: 'Weld repair on structural support bracket near Coke Oven Battery #1', zone: zoneMap.ZA._id, zoneCode: 'ZA', issuedTo: workers[0]._id, issuedBy: users[0]._id, status: 'active', safetyCheckResult: { status: 'safe', factors: [], explanation: 'Conditions within acceptable limits' }, validFrom: new Date(), validUntil: new Date(Date.now() + 8 * 60 * 60 * 1000), conditions: ['Fire watch required', 'Gas monitoring active'] },
      { permitNumber: 'PTW-0002', type: 'confined_space', title: 'Internal inspection of gas holder', description: 'Confined space entry for visual inspection of Gas Holder Tank A interior', zone: zoneMap.ZC._id, zoneCode: 'ZC', issuedTo: workers[4]._id, issuedBy: users[0]._id, status: 'pending', safetyCheckResult: { status: 'review_required', factors: ['Elevated methane readings in vicinity'], explanation: 'Review required — atmospheric conditions borderline' }, validFrom: new Date(), validUntil: new Date(Date.now() + 4 * 60 * 60 * 1000), conditions: ['Continuous atmospheric monitoring', 'Rescue team on standby'] },
      { permitNumber: 'PTW-0003', type: 'electrical', title: 'Motor replacement on conveyor', description: 'Replace drive motor on Belt Conveyor #3', zone: zoneMap.ZD._id, zoneCode: 'ZD', issuedTo: workers[2]._id, issuedBy: users[0]._id, status: 'active', safetyCheckResult: { status: 'safe', factors: [], explanation: 'Electrical work area clear' }, validFrom: new Date(), validUntil: new Date(Date.now() + 6 * 60 * 60 * 1000), conditions: ['LOTO procedure required'] },
      { permitNumber: 'PTW-0004', type: 'maintenance', title: 'Blast furnace refractory inspection', description: 'Visual inspection of blast furnace refractory lining', zone: zoneMap.ZB._id, zoneCode: 'ZB', issuedTo: workers[6]._id, issuedBy: users[0]._id, status: 'active', safetyCheckResult: { status: 'safe', factors: [], explanation: 'Zone conditions acceptable' }, validFrom: new Date(), validUntil: new Date(Date.now() + 5 * 60 * 60 * 1000), conditions: ['Heat-protective equipment required', 'Buddy system'] },
      { permitNumber: 'PTW-0005', type: 'height_work', title: 'Crane rail inspection', description: 'Overhead crane rail inspection at 15m height', zone: zoneMap.ZD._id, zoneCode: 'ZD', issuedTo: workers[2]._id, issuedBy: users[0]._id, status: 'pending', safetyCheckResult: { status: 'pending', factors: [], explanation: 'Awaiting evaluation' }, validFrom: new Date(), validUntil: new Date(Date.now() + 4 * 60 * 60 * 1000), conditions: ['Fall protection required', 'Ground exclusion zone'] },
    ]);
    console.log(`Created ${permits.length} work permits`);

    const incidents = await IncidentModel.insertMany([
      { incidentId: 'INCD-2024-001', type: 'near_miss', title: 'Near-miss: Elevated gas near hot work', description: 'Methane detector registered 8% LEL while hot work was in progress 15m away. Individual sensor below alarm threshold but compound risk identified by SafeSphere AI.', zone: zoneMap.ZA._id, zoneCode: 'ZA', severity: 'high', riskType: 'explosion_risk', riskScore: 62, rootCause: 'Simultaneous hot work and gradual gas accumulation from nearby coke oven seal degradation', contributingFactors: ['Methane at 8% LEL (below 10% alarm)', 'Active hot work permit', 'Wind direction carrying gas toward work area', 'Nearby equipment maintenance creating gaps in sealing'], actionsTaken: [{ action: 'Hot work suspended immediately', takenBy: 'Safety Officer', timestamp: new Date(Date.now() - 25 * 60 * 1000) }, { action: 'Area ventilated', takenBy: 'Operations', timestamp: new Date(Date.now() - 23 * 60 * 1000) }, { action: 'Gas leak investigation initiated', takenBy: 'Maintenance', timestamp: new Date(Date.now() - 20 * 60 * 1000) }], recommendedActions: ['Review gas monitoring placement near coke ovens', 'Implement wind-direction-aware permit conditions', 'Install additional methane detectors near hot work zones'], timeline: [{ event: 'Hot work permit issued', timestamp: new Date(Date.now() - 120 * 60 * 1000), source: 'permit_system' }, { event: 'Methane reading reached 8% LEL', timestamp: new Date(Date.now() - 30 * 60 * 1000), source: 'sensor' }, { event: 'Compound risk detected by SafeSphere AI', timestamp: new Date(Date.now() - 28 * 60 * 1000), source: 'risk_engine' }, { event: 'Work suspended, area ventilated', timestamp: new Date(Date.now() - 25 * 60 * 1000), source: 'emergency_response' }], status: 'resolved', isSimulated: true },
      { incidentId: 'INCD-2024-002', type: 'prevented_incident', title: 'Prevented: Confined space oxygen deficiency', description: 'AI predicted oxygen depletion in confined space 12 minutes before conditions would have become dangerous. Worker safely evacuated.', zone: zoneMap.ZC._id, zoneCode: 'ZC', severity: 'critical', riskType: 'oxygen_deficiency', riskScore: 78, rootCause: 'Oxygen displacement by nitrogen purge gas from adjacent maintenance activity', contributingFactors: ['Oxygen trending downward at 0.3%/min', 'Active nitrogen purge nearby', 'Confined space permit active', 'Worker inside confined space'], actionsTaken: [{ action: 'Worker evacuated from confined space', takenBy: 'SafeSphere AI', timestamp: new Date(Date.now() - 15 * 60 * 1000) }, { action: 'Nitrogen purge halted', takenBy: 'Operations', timestamp: new Date(Date.now() - 14 * 60 * 1000) }, { action: 'Atmospheric testing conducted', takenBy: 'Safety Team', timestamp: new Date(Date.now() - 12 * 60 * 1000) }], recommendedActions: ['Install continuous O2 monitoring in all confined spaces', 'Coordinate nitrogen purge schedules with confined space permits', 'Add interlock between purge systems and confined space permits'], timeline: [{ event: 'Confined space permit issued', timestamp: new Date(Date.now() - 45 * 60 * 1000), source: 'permit_system' }, { event: 'Oxygen reading at 20.5% (normal)', timestamp: new Date(Date.now() - 40 * 60 * 1000), source: 'sensor' }, { event: 'Nitrogen purge initiated nearby', timestamp: new Date(Date.now() - 35 * 60 * 1000), source: 'maintenance' }, { event: 'Oxygen trending down detected by AI', timestamp: new Date(Date.now() - 20 * 60 * 1000), source: 'risk_engine' }, { event: 'Compound risk prediction: 78% oxygen deficiency risk', timestamp: new Date(Date.now() - 18 * 60 * 1000), source: 'risk_engine' }, { event: 'Emergency evacuation initiated', timestamp: new Date(Date.now() - 15 * 60 * 1000), source: 'emergency_orchestrator' }, { event: 'Worker safely evacuated', timestamp: new Date(Date.now() - 12 * 60 * 1000), source: 'emergency_response' }], status: 'resolved', isSimulated: true },
      { incidentId: 'INCD-2024-003', type: 'near_miss', title: 'Near-miss: Pressure anomaly during maintenance', description: 'Pressure sensor detected elevated readings during maintenance on gas holder. Compound risk of pressure release identified.', zone: zoneMap.ZC._id, zoneCode: 'ZC', severity: 'moderate', riskType: 'pressure_anomaly', riskScore: 45, rootCause: 'Valve position error during maintenance allowed pressure buildup in gas holder', contributingFactors: ['Pressure at 1.08 atm (warning at 1.1)', 'Active maintenance on gas system', 'Valve position not verified'], actionsTaken: [{ action: 'Maintenance paused', takenBy: 'Supervisor', timestamp: new Date(Date.now() - 60 * 60 * 1000) }, { action: 'Valve position verified and corrected', takenBy: 'Technician', timestamp: new Date(Date.now() - 55 * 60 * 1000) }], recommendedActions: ['Implement valve position verification checklist', 'Add pressure monitoring alerts during maintenance'], timeline: [{ event: 'Maintenance started on gas holder', timestamp: new Date(Date.now() - 90 * 60 * 1000), source: 'maintenance' }, { event: 'Pressure reading at 1.08 atm', timestamp: new Date(Date.now() - 65 * 60 * 1000), source: 'sensor' }, { event: 'Risk detected, maintenance paused', timestamp: new Date(Date.now() - 60 * 60 * 1000), source: 'risk_engine' }, { event: 'Issue corrected, maintenance resumed', timestamp: new Date(Date.now() - 55 * 60 * 1000), source: 'maintenance' }], status: 'resolved', isSimulated: true },
    ]);
    console.log(`Created ${incidents.length} incidents`);

    const alerts = await AlertModel.insertMany([
      { alertId: 'ALRT-0001', type: 'risk_detected', title: 'Elevated Methane in Coke Oven Zone', message: 'Methane levels at 8% LEL with active hot-work permit. Compound risk detected.', severity: 'warning', zone: zoneMap.ZA._id, zoneCode: 'ZA', targetRoles: ['safety_officer', 'control_room'], isSimulated: true },
      { alertId: 'ALRT-0002', type: 'risk_detected', title: 'Oxygen Deficiency Risk — Gas Storage', message: 'Oxygen trending downward in confined space. Worker evacuation recommended.', severity: 'critical', zone: zoneMap.ZC._id, zoneCode: 'ZC', targetRoles: ['safety_officer', 'plant_manager', 'control_room'], isSimulated: true },
    ]);
    console.log(`Created ${alerts.length} alerts`);

    console.log('\n====================================');
    console.log('Seed completed successfully!');
    console.log('====================================\n');
    console.log('Demo accounts:');
    console.log('  Safety Officer: safety@safesphere.ai / demo123');
    console.log('  Plant Manager: manager@safesphere.ai / demo123');
    console.log('  Control Room:  control@safesphere.ai / demo123');
    console.log('  Worker:        worker@safesphere.ai / demo123');
    console.log('\nOr use Demo Login on the login page.');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seed();
