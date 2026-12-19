
import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    // publicId/fileName/size/mimeType describe files uploaded to
    // Cloudinary. Provider-hosted media (GIFs) and app-hosted
    // stickers only carry a URL, so these default to null.
    publicId: { type: String, default: null },
    fileName: { type: String, default: null },
    mimeType: { type: String, default: null },
    size: { type: Number, default: null },
    format: { type: String, default: null }
  },
  { _id: false }
);

const reactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    emoji: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    text: {
  type: String,
  required: function () {
    return !this.attachment;
  },
  default: "",
  trim: true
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
    status: {
      type: String,
      enum: ["sent", "delivered", "read"],
      default: "sent"
    },
    deliveredAt: {
      type: Date,
      default: null
    },
    readAt: {
      type: Date,
      default: null
    },
    readBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ],
    editedAt: {
      type: Date,
      default: null
    },
    deletedFor: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }],
    deletedForEveryone: {
      type: Boolean,
      default: false
    },
    isPinned: {
      type: Boolean,
      default: false
    },
    pinnedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    pinnedAt: {
      type: Date,
      default: null
    },
    reactions: {
      type: [reactionSchema],
      default: []
    },
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null
    },
    scheduledMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ScheduledMessage",
      default: null
    },
    idempotencyKey: {
      type: String,
      default: null,
      trim: true
    }
  },
  { timestamps: true }
);

messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index({ conversation: 1, isPinned: 1, pinnedAt: -1 });
messageSchema.index(
  { scheduledMessage: 1 },
  {
    unique: true,
    partialFilterExpression: {
      scheduledMessage: { $type: "objectId" }
    }
  }
);
messageSchema.index(
  { sender: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: "string" }
    }
  }
);

export const Message = mongoose.model("Message", messageSchema);
