import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  role: {
    type: String,
    enum: ['safety_officer', 'plant_manager', 'control_room', 'worker'],
    default: 'worker'
  },
  zone: { type: String, default: null },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date, default: null },
}, { timestamps: true });

userSchema.index({ role: 1 });
userSchema.index({ zone: 1 });

export default mongoose.model('User', userSchema);
