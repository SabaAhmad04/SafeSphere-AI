import mongoose from 'mongoose';

const incidentSchema = new mongoose.Schema({
  incidentId: { type: String, required: true, unique: true },
  type: { type: String, enum: ['incident', 'near_miss', 'prevented_incident', 'ai_detected'], required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
  zoneCode: { type: String, required: true },
  severity: { type: String, enum: ['low', 'moderate', 'high', 'critical'], required: true },
  riskType: { type: String, default: '' },
  riskScore: { type: Number, default: 0 },
  rootCause: { type: String, default: '' },
  contributingFactors: [{ type: String }],
  sensorData: [mongoose.Schema.Types.Mixed],
  actionsTaken: [{ action: String, takenBy: String, timestamp: Date }],
  recommendedActions: [{ type: String }],
  affectedWorkers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Worker' }],
  permits: [{ type: mongoose.Schema.Types.ObjectId, ref: 'WorkPermit' }],
  riskPrediction: { type: mongoose.Schema.Types.ObjectId, ref: 'RiskPrediction', default: null },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  timeline: [{ event: String, timestamp: Date, source: String }],
  status: { type: String, enum: ['open', 'investigating', 'resolved', 'closed'], default: 'open' },
  isSimulated: { type: Boolean, default: false },
  reportGenerated: { type: Boolean, default: false },
}, { timestamps: true });

incidentSchema.index({ zone: 1 });
incidentSchema.index({ type: 1 });
incidentSchema.index({ severity: 1 });
incidentSchema.index({ createdAt: -1 });

export default mongoose.model('Incident', incidentSchema);
