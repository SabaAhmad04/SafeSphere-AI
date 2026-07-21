import mongoose from 'mongoose';

const maintenanceRecordSchema = new mongoose.Schema({
  equipment: { type: mongoose.Schema.Types.ObjectId, ref: 'Equipment', required: true },
  equipmentCode: { type: String, required: true },
  zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
  zoneCode: { type: String, required: true },
  type: { type: String, enum: ['scheduled', 'emergency', 'corrective', 'preventive'], default: 'scheduled' },
  status: { type: String, enum: ['planned', 'in_progress', 'completed', 'cancelled'], default: 'planned' },
  description: { type: String, default: '' },
  assignedTo: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  startDate: { type: Date, required: true },
  endDate: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
  hazards: [{ type: String }],
}, { timestamps: true });

maintenanceRecordSchema.index({ zone: 1 });
maintenanceRecordSchema.index({ status: 1 });
maintenanceRecordSchema.index({ isActive: 1 });

export default mongoose.model('MaintenanceRecord', maintenanceRecordSchema);
