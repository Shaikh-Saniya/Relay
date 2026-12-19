import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: null },
    fileName: { type: String, default: null },
    mimeType: { type: String, default: null },
    size: { type: Number, default: null },
    format: { type: String, default: null }
  },
  { _id: false }
);

const broadcastResultSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      default: null
    },
    message: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null
    },
    status: {
      type: String,
      enum: ["sent", "failed"],
      required: true
    },
    error: {
      type: String,
      default: null,
      maxlength: 500
    }
  },
  { _id: false }
);

const broadcastSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },
    text: {
      type: String,
      default: "",
      trim: true,
      maxlength: 5000
    },
    messageType: {
      type: String,
      enum: [
        "text",
        "image",
        "video",
        "document",
        "audio",
        "gif",
        "sticker"
      ],
      default: "text"
    },
    attachment: {
      type: attachmentSchema,
      default: null
    },
    recipientIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ],
    results: {
      type: [broadcastResultSchema],
      default: []
    },
    status: {
      type: String,
      enum: ["processing", "completed"],
      default: "processing"
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

// Idempotency: one broadcast record per sender/key.
broadcastSchema.index(
  { sender: 1, idempotencyKey: 1 },
  { unique: true }
);
broadcastSchema.index({ sender: 1, createdAt: -1 });

export const Broadcast = mongoose.model(
  "Broadcast",
  broadcastSchema
);
