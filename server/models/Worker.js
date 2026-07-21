import mongoose from 'mongoose';

const workerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  employeeId: { type: String, required: true, unique: true },
  role: { type: String, default: 'operator' },
  department: { type: String, default: 'operations' },
  zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', default: null },
  zoneCode: { type: String, default: null },
  location: {
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 },
  },
  status: { type: String, enum: ['active', 'inactive', 'evacuating', 'at_risk', 'safe'], default: 'active' },
  shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift', default: null },
  certifications: [{ type: String }],
  emergencyContact: { name: String, phone: String },
  lastSeen: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

workerSchema.index({ zone: 1 });
workerSchema.index({ status: 1 });
workerSchema.index({ employeeId: 1 });

export default mongoose.model('Worker', workerSchema);
