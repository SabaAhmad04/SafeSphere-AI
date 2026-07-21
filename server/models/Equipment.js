import mongoose from 'mongoose';

const equipmentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  code: { type: String, required: true, unique: true },
  type: { type: String, required: true },
  zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
  zoneCode: { type: String, required: true },
  status: { type: String, enum: ['operational', 'maintenance', 'shutdown', 'fault'], default: 'operational' },
  lastMaintenance: { type: Date, default: null },
  nextMaintenance: { type: Date, default: null },
  criticality: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  location: {
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 },
  },
}, { timestamps: true });

equipmentSchema.index({ zone: 1 });
equipmentSchema.index({ status: 1 });

export default mongoose.model('Equipment', equipmentSchema);
