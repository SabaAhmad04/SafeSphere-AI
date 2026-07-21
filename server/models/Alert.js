import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema({
  alertId: { type: String, required: true, unique: true },
  type: {
    type: String,
    enum: ['risk_detected', 'zone_critical', 'permit_suspended', 'evacuation', 'sensor_alarm', 'equipment_fault', 'emergency'],
    required: true
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  severity: { type: String, enum: ['info', 'warning', 'critical', 'emergency'], required: true },
  zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', default: null },
  zoneCode: { type: String, default: null },
  riskPrediction: { type: mongoose.Schema.Types.ObjectId, ref: 'RiskPrediction', default: null },
  targetRoles: [{ type: String }],
  acknowledgedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isActive: { type: Boolean, default: true },
  isSimulated: { type: Boolean, default: false },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

alertSchema.index({ severity: 1 });
alertSchema.index({ isActive: 1 });
alertSchema.index({ createdAt: -1 });

export default mongoose.model('Alert', alertSchema);
