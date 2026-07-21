import mongoose from 'mongoose';

const safetyDocumentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  filename: { type: String, required: true },
  type: {
    type: String,
    enum: ['safety_manual', 'sop', 'incident_report', 'near_miss', 'regulation', 'training', 'other'],
    default: 'other'
  },
  content: { type: String, default: '' },
  embedding: [{ type: Number }],
  chunks: [{
    text: String,
    index: Number,
    embedding: [Number],
  }],
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  tags: [{ type: String }],
  isActive: { type: Boolean, default: true },
  fileSize: { type: Number, default: 0 },
  mimeType: { type: String, default: '' },
}, { timestamps: true });

safetyDocumentSchema.index({ type: 1 });
safetyDocumentSchema.index({ tags: 1 });

export default mongoose.model('SafetyDocument', safetyDocumentSchema);
