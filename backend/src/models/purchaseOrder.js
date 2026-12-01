
import mongoose from 'mongoose';

const purchaseOrderSchema = new mongoose.Schema(
  {
    number: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },

    vendor: {
      type: String,
      required: true,
      trim: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model(
  'PurchaseOrder',
  purchaseOrderSchema
);
