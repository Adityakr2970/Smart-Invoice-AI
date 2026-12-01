
import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    tolerancePercent: {
      type: Number,
      default: 1,
      min: 0,
      max: 100,
    },

    autoApprove: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Settings', settingsSchema);
