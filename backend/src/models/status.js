import mongoose from "mongoose";

const statusViewerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    viewedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const statusSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    type: {
      type: String,
      enum: ["text", "image", "video"],
      required: true
    },
    text: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000
    },
    mediaUrl: {
      type: String,
      default: null
    },
    mediaPublicId: {
      type: String,
      default: null
    },
    viewers: {
      type: [statusViewerSchema],
      default: []
    },
    expiresAt: {
      type: Date,
      required: true
    }
  },
  { timestamps: true }
);

statusSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

statusSchema.index({ user: 1, expiresAt: -1 });

export const Status = mongoose.model("Status", statusSchema);
