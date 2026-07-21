import mongoose from 'mongoose';

const zoneSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  code: { type: String, required: true, unique: true },
  type: { type: String, enum: ['production', 'storage', 'maintenance', 'control', 'office', 'hazardous'], default: 'production' },
  hazardClass: { type: String, enum: ['none', 'low', 'moderate', 'high', 'critical'], default: 'none' },
  coordinates: {
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 },
  },
  boundary: [{ lat: Number, lng: Number }],
  area: { type: Number, default: 0 },
  maxWorkers: { type: Number, default: 20 },
  currentRiskLevel: { type: String, enum: ['safe', 'moderate', 'high', 'critical'], default: 'safe' },
  currentRiskScore: { type: Number, default: 0, min: 0, max: 100 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

zoneSchema.index({ code: 1 });
zoneSchema.index({ currentRiskLevel: 1 });

export default mongoose.model('Zone', zoneSchema);
