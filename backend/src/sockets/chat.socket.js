
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { Server } from "socket.io";
import { User } from "../models/user.js";
import { Conversation } from "../models/conversation.js";

const onlineUsers = new Map();

const getCookieValue = (cookieHeader, cookieName) => {
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(";");

  for (const item of cookies) {
    const separatorIndex = item.indexOf("=");

    if (separatorIndex === -1) continue;

    const name = item.slice(0, separatorIndex).trim();
    const value = item.slice(separatorIndex + 1).trim();

    if (name === cookieName) {
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }

  return null;
};

export const initializeChatSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:3000",
      credentials: true
    }
  });

  io.use(async (socket, next) => {
    try {
      const cookieName = process.env.COOKIE_NAME || "exchango_session";

      const token = getCookieValue(
        socket.handshake.headers.cookie,
        cookieName
      );

      if (!token) {
        return next(new Error("Authentication required"));
      }

      const secret = process.env.JWT_SECRET;

      if (!secret || secret.length < 32) {
        return next(new Error("Server authentication configuration error"));
      }

      const decoded = jwt.verify(token, secret);

      const user = await User.findById(decoded.userId).select("_id");

      if (!user) {
        return next(new Error("User not found"));
      }

      socket.userId = user._id.toString();

      next();
    } catch {
      next(new Error("Invalid or expired session"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.userId;
    const wasOffline = !onlineUsers.has(userId);

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }

    onlineUsers.get(userId).add(socket.id);
    socket.join(`user:${userId}`);

    socket.emit("presence:initial", {
      onlineUserIds: [...onlineUsers.keys()]
    });

    if (wasOffline) {
      io.emit("presence:online", { userId });
    }

    socket.on("conversation:join", async (conversationId, callback) => {
      try {
        if (!mongoose.isValidObjectId(conversationId)) {
          if (typeof callback === "function") {
            callback({
              success: false,
              message: "Conversation not found"
            });
          }
          return;
        }

        const conversation = await Conversation.findOne({
          _id: conversationId,
          participants: userId
        }).select("_id");

        if (!conversation) {
          if (typeof callback === "function") {
            callback({
              success: false,
              message: "Conversation not found"
            });
          }
          return;
        }

        socket.join(`conversation:${conversationId}`);

        if (typeof callback === "function") {
          callback({ success: true });
        }
      } catch {
        if (typeof callback === "function") {
          callback({
            success: false,
            message: "Unable to join conversation"
          });
        }
      }
    });

    socket.on("typing:start", async (conversationId) => {
      try {
        if (
          typeof conversationId !== "string" ||
          !mongoose.isValidObjectId(conversationId)
        ) {
          return;
        }

        const conversation = await Conversation.findOne({
          _id: conversationId,
          participants: userId
        }).select("_id");

        if (!conversation) return;

        socket.to(`conversation:${conversationId}`).emit("typing:update", {
          conversationId,
          userId,
          isTyping: true
        });
      } catch {
        // Ignore invalid typing events
      }
    });

    socket.on("typing:stop", async (conversationId) => {
      try {
        if (
          typeof conversationId !== "string" ||
          !mongoose.isValidObjectId(conversationId)
        ) {
          return;
        }

        const conversation = await Conversation.findOne({
          _id: conversationId,
          participants: userId
        }).select("_id");

        if (!conversation) return;

        socket.to(`conversation:${conversationId}`).emit("typing:update", {
          conversationId,
          userId,
          isTyping: false
        });
      } catch {
        // Ignore invalid typing events
      }
    });

    socket.on("disconnect", () => {
      const userSockets = onlineUsers.get(userId);

      if (!userSockets) return;

      userSockets.delete(socket.id);

      if (userSockets.size === 0) {
        onlineUsers.delete(userId);
        io.emit("presence:offline", { userId });
      }
    });
  });

  return io;
};
