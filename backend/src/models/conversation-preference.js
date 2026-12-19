import mongoose from "mongoose";

const conversationPreferenceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true
    },
    isArchived: {
      type: Boolean,
      default: false
    },
    isFavourite: {
      type: Boolean,
      default: false
    },
    isMuted: {
      type: Boolean,
      default: false
    },
    mutedUntil: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

conversationPreferenceSchema.index(
  { user: 1, conversation: 1 },
  { unique: true }
);

export const ConversationPreference = mongoose.model(
  "ConversationPreference",
  conversationPreferenceSchema
);
