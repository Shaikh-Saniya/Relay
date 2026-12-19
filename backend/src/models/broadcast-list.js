import mongoose from "mongoose";

const broadcastListSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    recipients: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ]
  },
  { timestamps: true }
);

broadcastListSchema.index({ owner: 1, createdAt: -1 });

export const BroadcastList = mongoose.model(
  "BroadcastList",
  broadcastListSchema
);
