import mongoose from 'mongoose';

const riskPredictionSchema = new mongoose.Schema({
  riskId: { type: String, required: true, unique: true },
  zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
  zoneCode: { type: String, required: true },
  riskType: {
    type: String,
    enum: [
      'explosion_risk', 'fire_risk', 'toxic_exposure', 'oxygen_deficiency',
      'pressure_anomaly', 'thermal_risk', 'confined_space_risk', 'equipment_failure',
      'compound_risk', 'evacuation_required'
    ],
    required: true
  },
  severity: { type: String, enum: ['low', 'moderate', 'high', 'critical'], required: true },
  riskScore: { type: Number, required: true, min: 0, max: 100 },
  confidence: { type: Number, default: 0.85, min: 0, max: 1 },
  contributingFactors: [{
    factor: String,
    weight: Number,
    description: String,
    sensorValue: Number,
    threshold: Number,
  }],
  sensorData: [{ sensorId: String, sensorType: String, value: Number, unit: String, status: String }],
  affectedWorkers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Worker' }],
  activePermits: [{ type: mongoose.Schema.Types.ObjectId, ref: 'WorkPermit' }],
  maintenanceActivities: [{ type: mongoose.Schema.Types.ObjectId, ref: 'MaintenanceRecord' }],
  explanation: { type: String, default: '' },
  aiExplanation: { type: String, default: '' },
  recommendedActions: [{ type: String }],
  status: { type: String, enum: ['detected', 'confirmed', 'responding', 'resolved', 'false_positive'], default: 'detected' },
  detectedAt: { type: Date, default: Date.now },
  confirmedAt: { type: Date, default: null },
  resolvedAt: { type: Date, default: null },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  isActive: { type: Boolean, default: true },
  predictedTimeline: {
    currentRisk: { type: Number, default: 0 },
    withoutIntervention: [{
      timeMinutes: Number,
      projectedRisk: Number,
    }],
    withIntervention: [{
      timeMinutes: Number,
      projectedRisk: Number,
    }],
  },
}, { timestamps: true });

riskPredictionSchema.index({ zone: 1 });
riskPredictionSchema.index({ severity: 1 });
riskPredictionSchema.index({ status: 1 });
riskPredictionSchema.index({ detectedAt: -1 });
riskPredictionSchema.index({ isActive: 1 });

export default mongoose.model('RiskPrediction', riskPredictionSchema);
