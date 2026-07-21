import mongoose from 'mongoose';

const sensorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  code: { type: String, required: true, unique: true },
  type: {
    type: String,
    enum: ['methane', 'co', 'h2s', 'oxygen', 'temperature', 'pressure', 'smoke', 'co2', 'humidity'],
    required: true
  },
  zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
  location: {
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 },
  },
  unit: { type: String, required: true },
  minThreshold: { type: Number, default: 0 },
  warningThreshold: { type: Number, default: 0 },
  criticalThreshold: { type: Number, default: 0 },
  maxValue: { type: Number, default: 100 },
  currentValue: { type: Number, default: 0 },
  status: { type: String, enum: ['online', 'offline', 'maintenance', 'alarm'], default: 'online' },
  lastReading: { type: Date, default: Date.now },
  calibrationDate: { type: Date, default: null },
}, { timestamps: true });

sensorSchema.index({ zone: 1 });
sensorSchema.index({ type: 1 });
sensorSchema.index({ status: 1 });

export default mongoose.model('Sensor', sensorSchema);
