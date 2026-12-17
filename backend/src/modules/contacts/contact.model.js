
import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    contactUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

// A user can save another user only once.
contactSchema.index(
  { owner: 1, contactUser: 1 },
  { unique: true }
);

// Efficiently retrieve a user's contact list.
contactSchema.index({ owner: 1, createdAt: -1 });

export const Contact = mongoose.model("Contact", contactSchema);
