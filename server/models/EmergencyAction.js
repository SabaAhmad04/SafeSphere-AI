import mongoose from 'mongoose';

const emergencyActionSchema = new mongoose.Schema({
  emergencyId: { type: String, required: true, unique: true },
  riskPrediction: { type: mongoose.Schema.Types.ObjectId, ref: 'RiskPrediction', required: true },
  zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
  zoneCode: { type: String, required: true },
  type: { type: String, enum: ['evacuation', 'permit_suspension', 'area_isolation', 'emergency_shutdown', 'notification'], required: true },
  status: { type: String, enum: ['initiated', 'in_progress', 'completed', 'failed'], default: 'initiated' },
  description: { type: String, default: '' },
  affectedWorkers: [{ workerId: mongoose.Schema.Types.ObjectId, status: String }],
  evacuatedWorkers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Worker' }],
  suspendedPermits: [{ type: mongoose.Schema.Types.ObjectId, ref: 'WorkPermit' }],
  evacuationRoute: { type: String, default: '' },
  notifications: [{
    role: String,
    message: String,
    sentAt: Date,
    method: { type: String, default: 'in_app' },
  }],
  actionsLog: [{
    action: String,
    performedBy: String,
    timestamp: Date,
    status: String,
    isSimulated: { type: Boolean, default: true },
  }],
  initiatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  completedAt: { type: Date, default: null },
  isSimulated: { type: Boolean, default: true },
}, { timestamps: true });

emergencyActionSchema.index({ zone: 1 });
emergencyActionSchema.index({ status: 1 });

export default mongoose.model('EmergencyAction', emergencyActionSchema);
