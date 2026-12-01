import mongoose from "mongoose";

const invoiceSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },

  fileName: String,
  storedName: String,
  mimeType: String,

  // Cloudinary file information
  cloudinaryUrl: String,
  cloudinaryPublicId: String,
  cloudinaryResourceType: String,

  // AI-generated invoice explanation
  aiSummary: {
    type: String,
    default: "",
  },

  status: {
    type: String,
    default: "Processing",
    enum: ["Processing", "Approved", "Rejected", "Review"],
  },

  createdAt: {
    type: String,
    default: () => new Date().toISOString(),
  },

  progress: {
    type: Number,
    default: 0,
  },

  steps: [mongoose.Schema.Types.Mixed],

  extracted: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },

  rawText: String,

  po: {
    type: mongoose.Schema.Types.Mixed,
    default: { found: false },
  },

  comparison: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },

  issues: {
    type: [mongoose.Schema.Types.Mixed],
    default: [],
  },

  confidence: {
    type: Number,
    default: null,
  },

  decision: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
});

export default mongoose.model("Invoice", invoiceSchema);
