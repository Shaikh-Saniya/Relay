import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true
    },
    message: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null
    },
    type: {
      type: String,
      enum: ["direct_message", "group_message"],
      required: true
    },
    text: {
      type: String,
      required: true,
      maxlength: 300,
      trim: true
    },
    isRead: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

notificationSchema.index({
  recipient: 1,
  isRead: 1,
  createdAt: -1
});

export const Notification = mongoose.model(
  "Notification",
  notificationSchema
);
