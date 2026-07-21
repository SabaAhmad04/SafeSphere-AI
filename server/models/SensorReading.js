import mongoose from 'mongoose';

const sensorReadingSchema = new mongoose.Schema({
  sensor: { type: mongoose.Schema.Types.ObjectId, ref: 'Sensor', required: true },
  value: { type: Number, required: true },
  unit: { type: String, required: true },
  status: { type: String, enum: ['normal', 'warning', 'critical'], default: 'normal' },
  timestamp: { type: Date, default: Date.now },
}, { timestamps: true });

sensorReadingSchema.index({ sensor: 1, timestamp: -1 });
sensorReadingSchema.index({ timestamp: -1 });

export default mongoose.model('SensorReading', sensorReadingSchema);
