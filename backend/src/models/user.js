
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60
    },

    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    avatar: {
      url: {
        type: String,
        default: ""
      },
      publicId: {
        type: String,
        default: ""
      }
    },

    phone: {
      type: String,
      default: "",
      trim: true,
      maxlength: 20
    },

    about: {
      type: String,
      default: "Available",
      trim: true,
      maxlength: 150
    },

    theme: {
      type: String,
      enum: ["light", "dark"],
      default: "light"
    }
  },
  {
    timestamps: true
  }
);

export const User = mongoose.model("User", userSchema);
