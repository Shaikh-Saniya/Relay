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

const scheduledMessageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true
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
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null
    },
    scheduledAt: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      enum: [
        "scheduled",
        "processing",
        "sent",
        "failed",
        "cancelled"
      ],
      default: "scheduled"
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0
    },
    processingAt: {
      type: Date,
      default: null
    },
    lastAttemptAt: {
      type: Date,
      default: null
    },
    nextAttemptAt: {
      type: Date,
      default: null
    },
    sentAt: {
      type: Date,
      default: null
    },
    failedAt: {
      type: Date,
      default: null
    },
    cancelledAt: {
      type: Date,
      default: null
    },
    sentMessageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null
    },
    lastError: {
      type: String,
      default: null,
      maxlength: 500
    }
  },
  { timestamps: true }
);

// Atomic worker claim: find the next due scheduled messages.
scheduledMessageSchema.index({ status: 1, scheduledAt: 1 });
scheduledMessageSchema.index({ status: 1, nextAttemptAt: 1 });
scheduledMessageSchema.index({ sender: 1, status: 1, scheduledAt: 1 });

export const ScheduledMessage = mongoose.model(
  "ScheduledMessage",
  scheduledMessageSchema
);
