import mongoose from 'mongoose';

const workPermitSchema = new mongoose.Schema({
  permitNumber: { type: String, required: true, unique: true },
  type: {
    type: String,
    enum: ['hot_work', 'confined_space', 'electrical', 'height_work', 'excavation', 'maintenance'],
    required: true
  },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
  zoneCode: { type: String, required: true },
  issuedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: {
    type: String,
    enum: ['pending', 'approved', 'active', 'suspended', 'completed', 'expired', 'rejected'],
    default: 'pending'
  },
  safetyCheckResult: {
    status: { type: String, enum: ['safe', 'review_required', 'unsafe'], default: 'review_required' },
    factors: [{ type: String }],
    explanation: { type: String, default: '' },
  },
  validFrom: { type: Date, default: Date.now },
  validUntil: { type: Date, required: true },
  conditions: [{ type: String }],
  suspendedAt: { type: Date, default: null },
  suspensionReason: { type: String, default: '' },
  riskAssessment: {
    score: { type: Number, default: 0 },
    level: { type: String, enum: ['low', 'moderate', 'high', 'critical'], default: 'low' },
    factors: [{ factor: String, weight: Number }],
  },
}, { timestamps: true });

workPermitSchema.index({ zone: 1 });
workPermitSchema.index({ status: 1 });
workPermitSchema.index({ type: 1 });

export default mongoose.model('WorkPermit', workPermitSchema);
